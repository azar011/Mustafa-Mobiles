import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { BadInput, readBody, text, optText, oneOf, apiError } from "@/lib/validate";

export async function GET() {
  try {
    const admin = await getAuthenticatedAdmin();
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
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await readBody(req);
    const { staffId, status } = body;
    const type = oneOf(body.type, ["PICKUP", "DELIVERY"] as const, "type");
    const id = text(body.id, "Record");
    const notes = body.notes === undefined ? undefined : optText(body.notes, "Notes", 500);
    if (status !== undefined) {
      oneOf(status, type === "PICKUP"
        ? (["PENDING", "ASSIGNED", "PICKED_UP", "COMPLETED", "CANCELLED"] as const)
        : (["PENDING", "ASSIGNED", "OUT_FOR_DELIVERY", "DELIVERED", "FAILED", "CANCELLED"] as const), "status");
    }
    const scheduledDate = body.scheduledDate ? new Date(body.scheduledDate) : undefined;
    if (scheduledDate && Number.isNaN(scheduledDate.getTime())) throw new BadInput("Enter a valid date.");

    const current = type === "PICKUP"
      ? await prisma.pickupRequest.findUnique({ where: { id }, include: { booking: true } })
      : await prisma.delivery.findUnique({ where: { id }, include: { booking: true, order: true } });
    if (!current) throw new BadInput("Record not found.", 404);
    const parentStatus: string = current.booking?.status ?? ("order" in current ? current.order?.status : "") ?? "";
    if (status !== undefined && ["CANCELLED", "REFUND_INITIATED", "REFUNDED"].includes(parentStatus) && status !== "CANCELLED") {
      throw new BadInput("The booking or order is cancelled.", 409);
    }

    if (type === "PICKUP") {
      const updated = await prisma.pickupRequest.update({
        where: { id },
        data: {
          staffId: staffId !== undefined ? staffId : undefined,
          status: status !== undefined ? status : undefined,
          scheduledDate,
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
          scheduledDate,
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

      // a dispatched or delivered order shows the same stage to the customer
      if ((status === "OUT_FOR_DELIVERY" || status === "DELIVERED") && updated.orderId) {
        await prisma.productOrder.update({ where: { id: updated.orderId }, data: { status } });
      }

      return NextResponse.json({ success: true, delivery: updated });
    }
  } catch (error: any) {
    return apiError(error, "Failed to update pickup/delivery");
  }
}
