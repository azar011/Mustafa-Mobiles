import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { allowAttempt, clientIp } from "@/lib/rate-limit";
import { getAuthenticatedAdmin, getAuthenticatedCustomer } from "@/lib/auth";
import { validateServiceDistance, getShopSettings } from "@/lib/distance";
import { generateBookingNumber } from "@/lib/utils";
import { createPaymentOrder } from "@/lib/payment";
import { PaymentType } from "@prisma/client";
import { BadInput, readBody, text, optText, mobile, optEmail, optUrl, optUpi, apiError } from "@/lib/validate";

export async function GET(req: Request) {
  try {
    if (!(await getAuthenticatedAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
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
    const body = await readBody(req);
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
      throw new BadInput("Please fill in all required customer, brand, and address fields.");
    }
    const cleanName = text(customerName, "Name", 80);
    const cleanedPhone = mobile(customerPhone);
    const cleanEmail = optEmail(customerEmail);
    const cleanBrand = text(brand, "Brand", 60);
    const cleanModel = optText(model, "Model", 80);
    const cleanProblem = optText(problemCategory, "Problem type", 100) || "General Problem";
    const cleanDetails = optText(problemDescription, "Problem description", 1000) || "No specific details provided";
    const cleanDoor = text(doorNo, "Door number", 60);
    const cleanStreet = optText(street, "Street", 150);
    const cleanArea = text(area, "Area", 100);
    const cleanCity = text(city, "City", 80);
    const cleanPin = optText(pincode, "Pincode", 10) || "620020";
    if (!/^\d{6}$/.test(cleanPin)) throw new BadInput("Enter a 6-digit pincode.");
    const images = (Array.isArray(deviceImages) ? deviceImages.slice(0, 5) : [])
      .map((url: unknown) => optUrl(url))
      .filter(Boolean);

    const service = await prisma.serviceCategory.findUnique({ where: { id: text(serviceCategoryId, "Service") } });
    if (!service?.isActive) throw new BadInput("This service is not available. Please choose another.");
    if (!(await allowAttempt(`booking:${clientIp(req)}`, 10, 15))) {
      throw new BadInput("Too many bookings from this connection. Please try again later.", 429);
    }

    // Mobile number validated directly (OTP verification no longer mandatory)
    const isAuthenticPhone = true;

    // 2. CRITICAL DISTANCE VALIDATION (20 KM restriction check on backend)
    const distanceCheck = await validateServiceDistance({
      latitude: typeof latitude === "number" ? latitude : null,
      longitude: typeof longitude === "number" ? longitude : null,
      hasGps: Boolean(body.hasGps),
      doorNo: cleanDoor,
      street: cleanStreet,
      area: cleanArea,
      city: cleanCity,
      pincode: cleanPin,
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
    const pickupFee = shop.pickupFee ?? 0;
    const defaultUpiId = optUpi(body.customerUpiId);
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
            name: { equals: cleanName, mode: "insensitive" },
          },
        });
      }

      // an existing profile is never renamed or re-mailed by a booking form
      if (!customer) {
        customer = await tx.customer.create({
          data: { name: cleanName, phone: cleanedPhone, email: cleanEmail },
        });
      }

      // Reuse matching saved address or create a new one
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
            street: cleanStreet || cleanArea,
            area: cleanArea,
            city: cleanCity,
            district: optText(district, "District", 80) || cleanCity,
            state: optText(state, "State", 80) || "Tamil Nadu",
            pincode: cleanPin,
            landmark: optText(landmark, "Landmark", 150) || null,
            latitude: distanceCheck.customerLatitude,
            longitude: distanceCheck.customerLongitude,
            formatted: `${cleanDoor}, ${cleanStreet}, ${cleanArea}, ${cleanCity} - ${cleanPin}`,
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
          serviceCategoryId: service.id,
          brand: cleanBrand,
          model: cleanModel,
          problemCategory: cleanProblem,
          problemDescription: cleanDetails,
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
          notes: `Pickup requested by ${cleanName} (+91 ${cleanedPhone}). Awaiting admin call & confirmation.`,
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
          message: `Your pickup request (${bookingNumber}) for ${cleanBrand}${cleanModel ? ` ${cleanModel}` : ""} was sent to Mustafa Mobiles. Admin will call +91 ${cleanedPhone} shortly to confirm.`,
          type: "BOOKING_UPDATE",
          payload: { bookingId: newBooking.id, bookingNumber },
        },
      });

      // Save device images if provided
      for (const url of images) {
        await tx.serviceBookingImage.create({ data: { bookingId: newBooking.id, url, imageType: "DEVICE_CONDITION" } });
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
    return apiError(error, "Failed to create service booking");
  }
}
