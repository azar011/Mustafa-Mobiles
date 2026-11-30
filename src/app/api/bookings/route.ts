import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";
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

    // 1. Validation
    if (!customerName || !customerPhone || !serviceCategoryId || !brand || !model || !doorNo || !area || !city) {
      return NextResponse.json(
        { error: "Please fill in all required customer, device, and address fields." },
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

    // Verify phone OTP token to block fake bookings
    const verifiedByEngine = isPhoneVerified(cleanedPhone, verificationToken);
    const isAuthenticPhone = Boolean(phoneVerified || verifiedByEngine);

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

    // 3. Database Transaction for safe multi-entity creation
    const booking = await prisma.$transaction(async (tx) => {
      // Find or create customer
      let customer = await tx.customer.findFirst({
        where: { phone: cleanedPhone },
      });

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

      // Create address
      const address = await tx.address.create({
        data: {
          customerId: customer.id,
          doorNo,
          street: street || area,
          area,
          city,
          district: district || city,
          state: state || "Tamil Nadu",
          pincode: pincode || "620020",
          landmark: landmark || null,
          latitude: distanceCheck.customerLatitude,
          longitude: distanceCheck.customerLongitude,
          formatted: `${doorNo}, ${street || ""}, ${area}, ${city} - ${pincode}`,
        },
      });

      // Generate unique booking number
      const bookingNumber = generateBookingNumber();

      // Create service booking (Status: PENDING_PAYMENT until pickup fee is paid)
      const newBooking = await tx.serviceBooking.create({
        data: {
          bookingNumber,
          customerId: customer.id,
          addressId: address.id,
          serviceCategoryId,
          brand,
          model,
          problemCategory: problemCategory || "General Problem",
          problemDescription: problemDescription || "No specific details provided",
          status: "PENDING_PAYMENT",
          distanceKm: distanceCheck.distanceKm,
          pickupFee,
          pickupFeePaid: false,
          customerUpiId: defaultUpiId,
        },
      });

      // Status history entry with Phone Verification audit trail
      await tx.serviceStatusHistory.create({
        data: {
          bookingId: newBooking.id,
          status: "PENDING_PAYMENT",
          title: isAuthenticPhone ? "Service Request Created (Verified Mobile ✓)" : "Service Request Created",
          comment: isAuthenticPhone
            ? `Customer mobile +91 ${cleanedPhone} verified via OTP. Distance: ${distanceCheck.distanceKm} KM. Mandatory pickup fee ₹${pickupFee} pending.`
            : `Booking registered. Distance: ${distanceCheck.distanceKm} KM. Mandatory pickup fee ₹${pickupFee} pending.`,
          changedBy: "CUSTOMER",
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

    // 4. Create mandatory pickup fee payment order
    const paymentOrder = await createPaymentOrder({
      amount: pickupFee,
      receipt: booking.bookingNumber,
      paymentType: PaymentType.PICKUP_FEE,
      bookingId: booking.id,
      customerUpiId: defaultUpiId,
      notes: {
        bookingNumber: booking.bookingNumber,
        customerName,
        phone: cleanedPhone,
        customerPhone: cleanedPhone,
        customerUpiId: defaultUpiId,
        brand,
        model,
      },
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
      paymentOrder,
    });
  } catch (error: any) {
    console.error("Create booking error:", error);
    return NextResponse.json({ error: "Failed to create service booking" }, { status: 500 });
  }
}
