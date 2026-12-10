import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedCustomer } from "@/lib/auth";
import { validateServiceDistance, getShopSettings } from "@/lib/distance";
import { generateOrderNumber } from "@/lib/utils";
import { createPaymentOrder } from "@/lib/payment";
import { PaymentType, DeliveryType } from "@prisma/client";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const search = searchParams.get("search");

    const where: any = {};
    if (status) where.status = status as any;
    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: "insensitive" } },
        { customer: { name: { contains: search, mode: "insensitive" } } },
        { customer: { phone: { contains: search, mode: "insensitive" } } },
      ];
    }

    const orders = await prisma.productOrder.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        customer: true,
        address: true,
        items: { include: { product: true } },
        delivery: { include: { staff: true } },
        payments: { include: { refunds: true } },
        refunds: { orderBy: { createdAt: "desc" } },
        coupon: true,
      },
    });

    return NextResponse.json({ orders });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      customerName,
      customerPhone,
      customerEmail,
      items, // array of { productId, quantity }
      deliveryType, // 'DELIVERY' or 'STORE_PICKUP'
      doorNo,
      street,
      area,
      city,
      district,
      state,
      pincode,
      landmark,
      latitude,
      longitude,
      couponCode,
      notes,
    } = body;

    if (!customerName || !customerPhone || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Customer details and at least one item are required" },
        { status: 400 }
      );
    }

    const shop = await getShopSettings();
    const cleanedPhone = customerPhone.trim().replace(/\D/g, "").slice(-10);
    const customerSession = await getAuthenticatedCustomer();

    // 1. Stock validation & price calculation
    let subtotal = 0;
    const orderItemsToCreate: any[] = [];

    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
      });
      if (!product || !product.isActive) {
        return NextResponse.json(
          { error: `Product "${product?.name || item.productId}" is not available.` },
          { status: 400 }
        );
      }
      if (product.stock < item.quantity) {
        return NextResponse.json(
          { error: `Insufficient stock for "${product.name}". Only ${product.stock} units remaining.` },
          { status: 400 }
        );
      }

      const itemTotal = product.sellingPrice * item.quantity;
      subtotal += itemTotal;

      orderItemsToCreate.push({
        productId: product.id,
        productName: product.name,
        productSku: product.sku,
        price: product.sellingPrice,
        quantity: item.quantity,
        total: itemTotal,
      });
    }

    // 2. Distance validation for DELIVERY
    let distanceKm: number | null = null;
    let deliveryFee = 0;
    let customerCoords = { lat: 10.7868911, lng: 78.7003777 };

    if (deliveryType === "DELIVERY") {
      const distCheck = await validateServiceDistance({
        latitude: typeof latitude === "number" ? latitude : null,
        longitude: typeof longitude === "number" ? longitude : null,
        hasGps: Boolean(body.hasGps),
        doorNo,
        street,
        area,
        city,
        pincode,
      });

      if (!distCheck.allowed) {
        return NextResponse.json(
          {
            error: "Distance limit exceeded",
            allowed: false,
            distanceKm: distCheck.distanceKm,
            message: `Home delivery is available only within ${shop.maxRadiusKm} KM of Mustafa Mobile. Please visit our shop to purchase this product.`,
            shopAddress: shop.address,
            directionsUrl: distCheck.directionsUrl,
          },
          { status: 403 }
        );
      }

      distanceKm = distCheck.distanceKm;
      customerCoords = { lat: distCheck.customerLatitude, lng: distCheck.customerLongitude };
      // Apply admin-configured delivery fee (charge baseDeliveryFee if no free threshold or below threshold)
      deliveryFee =
        shop.freeDeliveryThreshold > 0 && subtotal >= shop.freeDeliveryThreshold
          ? 0
          : shop.baseDeliveryFee;
    }

    // 3. Coupon calculation
    let discount = 0;
    let couponRecord = null;
    if (couponCode) {
      couponRecord = await prisma.coupon.findFirst({
        where: {
          code: couponCode.trim().toUpperCase(),
          isActive: true,
          endDate: { gte: new Date() },
        },
      });

      if (couponRecord && subtotal >= couponRecord.minOrderAmount) {
        if (couponRecord.discountType === "PERCENTAGE") {
          discount = (subtotal * couponRecord.discountValue) / 100;
          if (couponRecord.maxDiscount && discount > couponRecord.maxDiscount) {
            discount = couponRecord.maxDiscount;
          }
        } else {
          discount = couponRecord.discountValue;
        }
      }
    }

    const totalAmount = Math.max(0, subtotal - discount + deliveryFee);
    const orderNumber = generateOrderNumber();

    // 4. Database Transaction
    const order = await prisma.$transaction(async (tx) => {
      // Prefer authenticated customer account so orders & addresses stay scoped to that user
      let customer = customerSession
        ? await tx.customer.findUnique({ where: { id: customerSession.customerId } })
        : null;

      if (!customer) {
        customer = await tx.customer.findFirst({
          where: {
            phone: cleanedPhone,
            name: { equals: customerName.trim(), mode: "insensitive" },
          },
        });
      }

      if (!customer) {
        customer = await tx.customer.create({
          data: {
            name: customerName.trim(),
            phone: cleanedPhone,
            email: customerEmail ? customerEmail.trim().toLowerCase() : null,
          },
        });
      }

      // Reuse matching saved address or create a new one
      const cleanDoor = (doorNo || "Shop Pickup").trim();
      const cleanArea = (area || "Tiruchirappalli").trim();
      const cleanCity = (city || "Tiruchirappalli").trim();
      const cleanPin = (pincode || "620020").trim();

      let address = await tx.address.findFirst({
        where: {
          customerId: customer.id,
          doorNo: { equals: cleanDoor, mode: "insensitive" },
          area: { equals: cleanArea, mode: "insensitive" },
          pincode: cleanPin,
        },
      });

      if (!address) {
        address = await tx.address.create({
          data: {
            customerId: customer.id,
            doorNo: cleanDoor,
            street: street?.trim() || "N/A",
            area: cleanArea,
            city: cleanCity,
            district: district?.trim() || cleanCity,
            state: state || "Tamil Nadu",
            pincode: cleanPin,
            landmark: landmark || null,
            latitude: customerCoords.lat || shop.latitude,
            longitude: customerCoords.lng || shop.longitude,
            formatted: `${cleanDoor}, ${street ? `${street}, ` : ""}${cleanArea}, ${cleanCity} - ${cleanPin}`,
          },
        });
      }

      // Create Product Order
      const newOrder = await tx.productOrder.create({
        data: {
          orderNumber,
          customerId: customer.id,
          addressId: address.id,
          deliveryType: (deliveryType as DeliveryType) || DeliveryType.DELIVERY,
          distanceKm,
          subtotal,
          discount,
          deliveryFee,
          totalAmount,
          couponId: couponRecord?.id || null,
          status: "PENDING_PAYMENT",
          notes,
          items: {
            create: orderItemsToCreate,
          },
        },
        include: { items: true },
      });

      // Update coupon usage
      if (couponRecord) {
        await tx.coupon.update({
          where: { id: couponRecord.id },
          data: { usedCount: { increment: 1 } },
        });
      }

      return newOrder;
    });

    // 5. Generate Payment Order
    const paymentOrder = await createPaymentOrder({
      amount: totalAmount,
      receipt: order.orderNumber,
      paymentType: PaymentType.PRODUCT_ORDER,
      orderId: order.id,
      notes: {
        orderNumber: order.orderNumber,
        customerName,
        phone: cleanedPhone,
      },
    });

    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        subtotal: order.subtotal,
        discount: order.discount,
        deliveryFee: order.deliveryFee,
        totalAmount: order.totalAmount,
        status: order.status,
      },
      paymentOrder,
    });
  } catch (error: any) {
    console.error("Product checkout error:", error);
    return NextResponse.json({ error: "Failed to process checkout" }, { status: 500 });
  }
}
