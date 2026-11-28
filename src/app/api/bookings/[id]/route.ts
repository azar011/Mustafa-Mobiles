import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { ServiceStatus } from "@prisma/client";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const booking = await prisma.serviceBooking.findFirst({
      where: {
        OR: [{ id }, { bookingNumber: id }],
      },
      include: {
        customer: true,
        address: true,
        serviceCategory: true,
        technician: true,
        images: true,
        pickupRequest: { include: { staff: true } },
        delivery: { include: { staff: true } },
        quotation: {
          include: { items: true },
        },
        statusHistory: {
          orderBy: { createdAt: "desc" },
        },
        payments: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    return NextResponse.json({ booking });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch booking details" }, { status: 500 });
  }
}

// Normalization map to convert common status aliases into valid Prisma ServiceStatus enum values
const STATUS_NORMALIZATION: Record<string, ServiceStatus> = {
  // Step 1: Orders
  PENDING_PAYMENT: "PENDING_PAYMENT",
  PAYMENT_COMPLETED: "PAYMENT_COMPLETED",
  PICKUP_REQUESTED: "PICKUP_REQUESTED",

  // Step 2: Pickup
  PICKUP_ASSIGNED: "PICKUP_ASSIGNED",
  PICKUP_SCHEDULED: "PICKUP_ASSIGNED",
  SCHEDULE_PICKUP: "PICKUP_ASSIGNED",
  ASSIGN_PICKUP: "PICKUP_ASSIGNED",
  DEVICE_PICKED_UP: "DEVICE_PICKED_UP",
  DEVICE_COLLECTED: "DEVICE_PICKED_UP",
  PICKED_UP: "DEVICE_PICKED_UP",
  RECEIVED_AT_SHOP: "RECEIVED_AT_SHOP",
  AT_SHOP: "RECEIVED_AT_SHOP",

  // Step 3: Service & Repair
  UNDER_INSPECTION: "UNDER_INSPECTION",
  INSPECTION_COMPLETED: "UNDER_INSPECTION",
  INSPECTION: "UNDER_INSPECTION",
  REPAIR_ESTIMATE_PREPARED: "REPAIR_ESTIMATE_PREPARED",
  AWAITING_CUSTOMER_APPROVAL: "AWAITING_CUSTOMER_APPROVAL",
  QUOTATION_SENT: "AWAITING_CUSTOMER_APPROVAL",
  REPAIR_APPROVED: "REPAIR_APPROVED",
  APPROVED: "REPAIR_APPROVED",
  REPAIR_IN_PROGRESS: "REPAIR_IN_PROGRESS",
  REPAIRING: "REPAIR_IN_PROGRESS",
  REPAIR_COMPLETED: "REPAIR_COMPLETED",
  COMPLETED: "REPAIR_COMPLETED",

  // Step 4: Delivery
  READY_FOR_DELIVERY: "READY_FOR_DELIVERY",
  READY: "READY_FOR_DELIVERY",
  DELIVERY_ASSIGNED: "DELIVERY_ASSIGNED",
  SCHEDULE_DELIVERY: "DELIVERY_ASSIGNED",
  OUT_FOR_DELIVERY: "OUT_FOR_DELIVERY",
  DELIVERED: "DELIVERED",
  CANCELLED: "CANCELLED",
  REJECTED: "CANCELLED",
  CANCEL: "CANCELLED",
  REJECT: "CANCELLED",
};

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthenticatedAdmin(true);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized: Admin session required" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { status, technicianId, inspectionNotes, historyComment, historyTitle } = body;

    const existing = await prisma.serviceBooking.findFirst({
      where: {
        OR: [{ id }, { bookingNumber: id }],
      },
      include: { customer: true, address: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    // Map status safely through normalization dictionary
    let normalizedStatus: ServiceStatus | undefined = undefined;
    if (status) {
      const upper = String(status).trim().toUpperCase();
      normalizedStatus = STATUS_NORMALIZATION[upper] || (upper as ServiceStatus);
    }

    // Update booking fields
    const updated = await prisma.serviceBooking.update({
      where: { id: existing.id },
      data: {
        status: normalizedStatus || undefined,
        technicianId: technicianId !== undefined ? technicianId : undefined,
        inspectionNotes: inspectionNotes !== undefined ? inspectionNotes : undefined,
      },
      include: {
        customer: true,
        address: true,
        serviceCategory: true,
        technician: true,
        quotation: { include: { items: true } },
        pickupRequest: true,
        delivery: true,
      },
    });

    // If status changed, record in history
    if (normalizedStatus && normalizedStatus !== existing.status) {
      await prisma.serviceStatusHistory.create({
        data: {
          bookingId: existing.id,
          status: normalizedStatus,
          title: historyTitle || `Stage updated to ${normalizedStatus.replace(/_/g, " ")}`,
          comment: historyComment || `Updated by ${admin.name} (Owner)`,
          changedBy: admin.name || "Mustafa (Owner)",
        },
      });

      // Synchronize with PickupRequest or Delivery entities as appropriate
      try {
        if (normalizedStatus === "DEVICE_PICKED_UP") {
          const pickupReq = await prisma.pickupRequest.findFirst({ where: { bookingId: existing.id } });
          if (pickupReq) {
            await prisma.pickupRequest.update({
              where: { id: pickupReq.id },
              data: { status: "PICKED_UP" },
            });
          }
        } else if (normalizedStatus === "RECEIVED_AT_SHOP") {
          const pickupReq = await prisma.pickupRequest.findFirst({ where: { bookingId: existing.id } });
          if (pickupReq) {
            await prisma.pickupRequest.update({
              where: { id: pickupReq.id },
              data: { status: "COMPLETED" },
            });
          }
        } else if (normalizedStatus === "OUT_FOR_DELIVERY") {
          const existingDelivery = await prisma.delivery.findFirst({ where: { bookingId: existing.id } });
          if (existingDelivery) {
            await prisma.delivery.update({
              where: { id: existingDelivery.id },
              data: { status: "OUT_FOR_DELIVERY" },
            });
          } else {
            await prisma.delivery.create({
              data: {
                bookingId: existing.id,
                status: "OUT_FOR_DELIVERY",
                trackingNotes: "Dispatched by Mustafa for doorstep delivery",
              },
            });
          }
        } else if (normalizedStatus === "DELIVERED") {
          const existingDelivery = await prisma.delivery.findFirst({ where: { bookingId: existing.id } });
          if (existingDelivery) {
            await prisma.delivery.update({
              where: { id: existingDelivery.id },
              data: { status: "DELIVERED" },
            });
          } else {
            await prisma.delivery.create({
              data: {
                bookingId: existing.id,
                status: "DELIVERED",
                trackingNotes: "Safely delivered to customer by Mustafa",
              },
            });
          }
        } else if (normalizedStatus === "CANCELLED") {
          const pickupReq = await prisma.pickupRequest.findFirst({ where: { bookingId: existing.id } });
          if (pickupReq) {
            await prisma.pickupRequest.update({
              where: { id: pickupReq.id },
              data: { status: "CANCELLED" },
            });
          }
          const delivery = await prisma.delivery.findFirst({ where: { bookingId: existing.id } });
          if (delivery) {
            await prisma.delivery.update({
              where: { id: delivery.id },
              data: { status: "CANCELLED" },
            });
          }
        }
      } catch (syncErr) {
        console.warn("Could not sync pickup/delivery sub-table:", syncErr);
      }
    }

    return NextResponse.json({ success: true, booking: updated });
  } catch (error: any) {
    console.error("Update booking error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to update booking status" },
      { status: 500 }
    );
  }
}
