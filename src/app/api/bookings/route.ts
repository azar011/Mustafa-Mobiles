import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin, getAuthenticatedCustomer } from "@/lib/auth";
import { validateServiceDistance, getShopSettings } from "@/lib/distance";
import { generateBookingNumber } from "@/lib/utils";
import { createPaymentOrder } from "@/lib/payment";
import { isPhoneVerified } from "@/lib/otp";
import { PaymentType } from "@prisma/client";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const search = searchParams.get("search");

    const where: any = {};
    if (status) {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { bookingNumber: { contains: search, mode: "insensitive" } },
        { customer: { name: { contains: search, mode: "insensitive" } } },
        { customer: { phone: { contains: search, mode: "insensitive" } } },
        { model: { contains: search, mode: "insensitive" } },
        { brand: { contains: search, mode: "insensitive" } },
      ];
    }

    const rawBookings = await prisma.serviceBooking.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        customer: true,
        address: true,
        serviceCategory: true,
        technician: true,
        quotation: true,
        pickupRequest: { include: { staff: true } },
        delivery: { include: { staff: true } },
        payments: { include: { refunds: true } },
        statusHistory: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    // Annotate phone verification status based on OTP audit trail
    const bookings = rawBookings.map((b) => {
      const isVerified = (b.statusHistory || []).some(
        (h) =>
          h.title?.toLowerCase().includes("verified") ||
          (h.comment && h.comment.toLowerCase().includes("verified via mobile otp")) ||
          (h.comment && h.comment.toLowerCase().includes("otp verified"))
      );
      return {
        ...b,
        phoneVerified: isVerified,
      };
    });

    return NextResponse.json({ bookings });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch bookings" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      customerName,
      customerPhone,
      customerEmail,
      serviceCategoryId,
      brand,
      model,
      problemCategory,
      problemDescription,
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
      deviceImages, // Array of URLs if uploaded
      phoneVerified,
      verificationToken,
    } = body;

    // 1. Validation (model is optional for users who only know the brand)
    if (!customerName || !customerPhone || !serviceCategoryId || !brand || !doorNo || !area || !city) {
      return NextResponse.json(
        { error: "Please fill in all required customer, brand, and address fields." },
        { status: 400 }
      );
    }

    const cleanedPhone = customerPhone.trim().replace(/\D/g, "").slice(-10);
    if (cleanedPhone.length !== 10) {
      return NextResponse.json(
        { error: "Please provide a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    // Mobile number validated directly (OTP verification no longer mandatory)
    const isAuthenticPhone = true;

    // 2. CRITICAL DISTANCE VALIDATION (20 KM restriction check on backend)
    const distanceCheck = await validateServiceDistance({
      latitude: typeof latitude === "number" ? latitude : null,
      longitude: typeof longitude === "number" ? longitude : null,
      hasGps: Boolean(body.hasGps),
      doorNo,
      street,
      area,
      city,
      pincode,
    });

    if (!distanceCheck.allowed) {
      return NextResponse.json(
        {
          error: "Distance limit exceeded",
          allowed: false,
          distanceKm: distanceCheck.distanceKm,
          maxRadiusKm: distanceCheck.maxRadiusKm,
          message: distanceCheck.message,
          shopAddress: distanceCheck.shopAddress,
          directionsUrl: distanceCheck.directionsUrl,
        },
        { status: 403 }
      );
    }

    const shop = await getShopSettings();
    const pickupFee = shop.pickupFee || 1.0;
    const defaultUpiId = body.customerUpiId?.trim() || `${cleanedPhone}@upi`;
    const customerSession = await getAuthenticatedCustomer();

    // 3. Database Transaction for safe multi-entity creation
    const booking = await prisma.$transaction(async (tx) => {
      // Prefer authenticated customer, else match by phone + name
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
      } else {
        customer = await tx.customer.update({
          where: { id: customer.id },
          data: {
            name: customerName.trim(),
            email: customerEmail ? customerEmail.trim().toLowerCase() : customer.email,
          },
        });
      }

      // Reuse matching saved address or create a new one
      const cleanDoor = doorNo.trim();
      const cleanArea = area.trim();
      const cleanCity = city.trim();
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
            street: street || cleanArea,
            area: cleanArea,
            city: cleanCity,
            district: district || cleanCity,
            state: state || "Tamil Nadu",
            pincode: cleanPin,
            landmark: landmark || null,
            latitude: distanceCheck.customerLatitude,
            longitude: distanceCheck.customerLongitude,
            formatted: `${cleanDoor}, ${street || ""}, ${cleanArea}, ${cleanCity} - ${cleanPin}`,
          },
        });
      }

      // Generate unique booking number
      const bookingNumber = generateBookingNumber();

      // Create service booking (Status: PICKUP_REQUESTED until admin calls customer to accept/reject)
      const newBooking = await tx.serviceBooking.create({
        data: {
          bookingNumber,
          customerId: customer.id,
          addressId: address.id,
          serviceCategoryId,
          brand: brand.trim(),
          model: (model || "").trim(),
          problemCategory: problemCategory || "General Problem",
          problemDescription: problemDescription || "No specific details provided",
          status: "PICKUP_REQUESTED",
          distanceKm: distanceCheck.distanceKm,
          pickupFee,
          pickupFeePaid: false,
          customerUpiId: defaultUpiId,
        },
      });

      // Create PickupRequest immediately so admin sees it in Pickup Queue
      await tx.pickupRequest.create({
        data: {
          bookingId: newBooking.id,
          status: "PENDING",
          notes: `Pickup requested by ${customerName.trim()} (+91 ${cleanedPhone}). Awaiting admin call & confirmation.`,
        },
      });

      // Status history entry
      await tx.serviceStatusHistory.create({
        data: {
          bookingId: newBooking.id,
          status: "PICKUP_REQUESTED",
          title: "Pickup Request Submitted",
          comment: `Pickup request received for +91 ${cleanedPhone} (${distanceCheck.distanceKm} KM). Awaiting admin call to confirm and accept or reject pickup.`,
          changedBy: "CUSTOMER",
        },
      });

      // Customer notification
      await tx.notification.create({
        data: {
          customerId: customer.id,
          title: "Pickup Request Submitted",
          message: `Your pickup request (${bookingNumber}) for ${brand.trim()}${model?.trim() ? ` ${model.trim()}` : ""} was sent to Mustafa Mobiles. Admin will call +91 ${cleanedPhone} shortly to confirm.`,
          type: "BOOKING_UPDATE",
          payload: { bookingId: newBooking.id, bookingNumber },
        },
      });

      // Save device images if provided
      if (Array.isArray(deviceImages) && deviceImages.length > 0) {
        for (const imgUrl of deviceImages) {
          if (imgUrl) {
            await tx.serviceBookingImage.create({
              data: {
                bookingId: newBooking.id,
                url: imgUrl,
                imageType: "DEVICE_CONDITION",
              },
            });
          }
        }
      }

      return newBooking;
    });

    return NextResponse.json({
      success: true,
      booking: {
        id: booking.id,
        bookingNumber: booking.bookingNumber,
        status: booking.status,
        distanceKm: booking.distanceKm,
        pickupFee,
        customerUpiId: defaultUpiId,
      },
    });
  } catch (error: any) {
    console.error("Create booking error:", error);
    return NextResponse.json({ error: "Failed to create service booking" }, { status: 500 });
  }
}
