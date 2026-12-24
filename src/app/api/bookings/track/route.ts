import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateServiceDistance } from "@/lib/distance";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const bookingNumber = searchParams.get("bookingNumber")?.trim();
    const phone = searchParams.get("phone")?.trim().replace(/\D/g, "").slice(-10);

    if (!bookingNumber || !phone || phone.length !== 10) {
      return NextResponse.json(
        { error: "Both Booking Number and 10-digit Mobile Number are required for tracking." },
        { status: 400 }
      );
    }

    let booking = await prisma.serviceBooking.findFirst({
      where: {
        bookingNumber: { equals: bookingNumber, mode: "insensitive" },
        customer: { phone: { endsWith: phone } },
      },
      include: {
        customer: true,
        address: true,
        serviceCategory: true,
        technician: true,
        images: true,
        pickupRequest: { include: { staff: true } },
        delivery: { include: { staff: true } },
        quotation: { include: { items: true } },
        statusHistory: { orderBy: { createdAt: "desc" } },
        payments: {
          include: { refunds: true },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!booking) {
      return NextResponse.json(
        { error: "No matching service booking found with the provided details. Please verify your booking number and phone." },
        { status: 404 }
      );
    }

    // Auto-fix if distanceKm was previously 0
    if ((booking.distanceKm === 0 || !booking.distanceKm) && booking.address) {
      try {
        const val = await validateServiceDistance({
          latitude: booking.address.latitude,
          longitude: booking.address.longitude,
          doorNo: booking.address.doorNo,
          street: booking.address.street,
          area: booking.address.area,
          city: booking.address.city,
          pincode: booking.address.pincode,
        });

        if (val.distanceKm > 0) {
          await prisma.serviceBooking.update({
            where: { id: booking.id },
            data: { distanceKm: val.distanceKm },
          });
          booking.distanceKm = val.distanceKm;
        }
      } catch (e) {
        console.warn("Could not recalculate distance on track:", e);
      }
    }

    return NextResponse.json({ booking });
  } catch (error: any) {
    console.error("Tracking error:", error);
    return NextResponse.json({ error: "Failed to track booking" }, { status: 500 });
  }
}
