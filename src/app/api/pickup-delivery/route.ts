import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";

export async function GET() {
  try {
    const admin = await getAuthenticatedAdmin(true);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const pickups = await prisma.pickupRequest.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        staff: true,
        booking: {
          include: {
            customer: true,
            address: true,
            serviceCategory: true,
            payments: true,
          },
        },
      },
    });

    const deliveries = await prisma.delivery.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        staff: true,
        order: {
          include: { customer: true, address: true },
        },
        booking: {
          include: { customer: true, address: true, serviceCategory: true },
        },
      },
    });

    return NextResponse.json({ pickups, deliveries });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch pickup & delivery data" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin(true);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { type, id, staffId, status, scheduledDate, notes } = body;

    if (type === "PICKUP") {
      const updated = await prisma.pickupRequest.update({
        where: { id },
        data: {
          staffId: staffId !== undefined ? staffId : undefined,
          status: status !== undefined ? status : undefined,
          scheduledDate: scheduledDate ? new Date(scheduledDate) : undefined,
          notes: notes !== undefined ? notes : undefined,
        },
        include: { staff: true, booking: true },
      });

      // If status changed to PICKED_UP or ASSIGNED, sync with ServiceBooking status
      if (status === "ASSIGNED") {
        await prisma.serviceBooking.update({
          where: { id: updated.bookingId },
          data: { status: "PICKUP_ASSIGNED" },
        });
      } else if (status === "PICKED_UP") {
        await prisma.serviceBooking.update({
          where: { id: updated.bookingId },
          data: { status: "DEVICE_PICKED_UP" },
        });
      }

      return NextResponse.json({ success: true, pickup: updated });
    } else {
      const updated = await prisma.delivery.update({
        where: { id },
        data: {
          staffId: staffId !== undefined ? staffId : undefined,
          status: status !== undefined ? status : undefined,
          scheduledDate: scheduledDate ? new Date(scheduledDate) : undefined,
          trackingNotes: notes !== undefined ? notes : undefined,
        },
        include: { staff: true },
      });

      if (status === "OUT_FOR_DELIVERY" && updated.bookingId) {
        await prisma.serviceBooking.update({
          where: { id: updated.bookingId },
          data: { status: "OUT_FOR_DELIVERY" },
        });
      } else if (status === "DELIVERED" && updated.bookingId) {
        await prisma.serviceBooking.update({
          where: { id: updated.bookingId },
          data: { status: "DELIVERED" },
        });
      }

      return NextResponse.json({ success: true, delivery: updated });
    }
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to update pickup/delivery" }, { status: 500 });
  }
}
