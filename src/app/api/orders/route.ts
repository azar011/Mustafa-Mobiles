import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { allowAttempt, clientIp } from "@/lib/rate-limit";
import { isCouponUsable } from "@/lib/coupon";
import { getAuthenticatedAdmin, getAuthenticatedCustomer } from "@/lib/auth";
import { validateServiceDistance, getShopSettings } from "@/lib/distance";
import { generateOrderNumber } from "@/lib/utils";
import { createPaymentOrder } from "@/lib/payment";
import { PaymentType, DeliveryType } from "@prisma/client";
import { BadInput, readBody, text, optText, mobile, optEmail, oneOf, apiError } from "@/lib/validate";

export async function GET(req: Request) {
  try {
    if (!(await getAuthenticatedAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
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
    const body = await readBody(req);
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

    if (!customerName || !customerPhone || !Array.isArray(items) || items.length === 0 || items.length > 50) {
      return NextResponse.json(
        { error: "Customer details and at least one item are required" },
        { status: 400 }
      );
    }

    // Quantities must be positive whole numbers; the same product listed twice is added up
    const quantities = new Map<string, number>();
    for (const item of items) {
      if (!item?.productId || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 100) {
        return NextResponse.json({ error: "Each item needs a quantity from 1 to 100." }, { status: 400 });
      }
      quantities.set(item.productId, (quantities.get(item.productId) || 0) + item.quantity);
    }

    const shop = await getShopSettings();
    const cleanName = text(customerName, "Name", 80);
    const cleanedPhone = mobile(customerPhone);
    const cleanEmail = optEmail(customerEmail);
    oneOf(deliveryType, ["DELIVERY", "STORE_PICKUP"] as const, "delivery type");
    const addressText = {
      doorNo: optText(doorNo, "Door number", 60),
      street: optText(street, "Street", 150),
      area: optText(area, "Area", 100),
      city: optText(city, "City", 80),
      pincode: optText(pincode, "Pincode", 10),
    };
    if (deliveryType === "DELIVERY" && (!addressText.doorNo || !addressText.area || !addressText.city)) {
      throw new BadInput("Enter door number, area and city for home delivery.");
    }
    if (addressText.pincode && !/^\d{6}$/.test(addressText.pincode)) throw new BadInput("Enter a 6-digit pincode.");
    const orderNotes = optText(notes, "Notes", 500) || undefined;
    if (!(await allowAttempt(`order:${clientIp(req)}`, 30, 15))) {
      throw new BadInput("Too many orders from this connection. Please try again later.", 429);
    }
    const customerSession = await getAuthenticatedCustomer();

    // 1. Stock validation & price calculation
    let subtotal = 0;
    const orderItemsToCreate: any[] = [];

    for (const [productId, quantity] of quantities) {
      const item = { productId, quantity };
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
      });
      if (!product || !product.isActive) {
        return NextResponse.json(
          { error: `Product "${product?.name || item.productId}" is not available.` },
          { status: 400 }
        );
      }
      // Units already paid for but not yet confirmed by the admin are not for sale
      const held = await prisma.orderItem.aggregate({
        where: { productId: product.id, order: { status: "PAYMENT_COMPLETED" } },
        _sum: { quantity: true },
      });
      const available = Math.max(0, product.stock - (held._sum.quantity || 0));
      if (available < item.quantity) {
        return NextResponse.json(
          { error: `Insufficient stock for "${product.name}". Only ${available} units remaining.` },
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
        ...addressText,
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
      const found = await prisma.coupon.findUnique({
        where: { code: String(couponCode).trim().toUpperCase() },
      });
      // Only a coupon that really applies is attached to the order
      couponRecord = found && isCouponUsable(found) && subtotal >= found.minOrderAmount ? found : null;

      if (couponRecord) {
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
            name: { equals: cleanName, mode: "insensitive" },
          },
        });
      }

      if (!customer) {
        customer = await tx.customer.create({
          data: {
            name: cleanName,
            phone: cleanedPhone,
            email: cleanEmail,
          },
        });
      }

      // Reuse matching saved address or create a new one
      const cleanDoor = addressText.doorNo || "Shop Pickup";
      const cleanArea = addressText.area || "Tiruchirappalli";
      const cleanCity = addressText.city || "Tiruchirappalli";
      const cleanPin = addressText.pincode || "620020";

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
            street: addressText.street || "N/A",
            area: cleanArea,
            city: cleanCity,
            district: optText(district, "District", 80) || cleanCity,
            state: optText(state, "State", 80) || "Tamil Nadu",
            pincode: cleanPin,
            landmark: optText(landmark, "Landmark", 150) || null,
            latitude: customerCoords.lat || shop.latitude,
            longitude: customerCoords.lng || shop.longitude,
            formatted: `${cleanDoor}, ${addressText.street ? `${addressText.street}, ` : ""}${cleanArea}, ${cleanCity} - ${cleanPin}`,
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
          notes: orderNotes,
          items: {
            create: orderItemsToCreate,
          },
        },
        include: { items: true },
      });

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
        customerName: cleanName,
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
    return apiError(error, "Failed to process checkout");
  }
}
