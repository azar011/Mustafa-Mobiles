import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { ServiceStatus } from "@prisma/client";
import { BadInput, readBody, optText, oneOf, optUpi, apiError } from "@/lib/validate";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await getAuthenticatedAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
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
          include: { refunds: true },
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
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized: Admin session required" }, { status: 401 });
    }

    const { id } = await params;
    const body = await readBody(req);
    const { status, technicianId, refundImmediate, refundRefId } = body;
    const inspectionNotes = body.inspectionNotes === undefined ? undefined : optText(body.inspectionNotes, "Notes", 2000);
    const historyComment = optText(body.historyComment, "Comment", 1000);
    const historyTitle = optText(body.historyTitle, "Title", 150);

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

    if (normalizedStatus) {
      oneOf(normalizedStatus, Object.values(ServiceStatus), "booking status");
      if (normalizedStatus !== existing.status && (existing.status === "CANCELLED" || existing.status === "DELIVERED")) {
        throw new BadInput(`This booking is already ${existing.status.toLowerCase()} and cannot be moved.`, 409);
      }
      if (normalizedStatus === "CANCELLED" && existing.pickupFeePaid && refundImmediate && !optText(refundRefId, "UTR", 40)) {
        throw new BadInput("Send the money first, then enter the UTR / reference number of that transfer.");
      }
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
        payments: { include: { refunds: true } },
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

      // Synchronize with PickupRequest, Delivery, and Customer Notifications as appropriate
      try {
        if (normalizedStatus === "PICKUP_ASSIGNED") {
          const pickupReq = await prisma.pickupRequest.findFirst({ where: { bookingId: existing.id } });
          if (pickupReq) {
            await prisma.pickupRequest.update({
              where: { id: pickupReq.id },
              data: {
                status: "ASSIGNED",
                notes: historyComment || "Admin called customer and accepted pickup.",
              },
            });
          } else {
            await prisma.pickupRequest.create({
              data: {
                bookingId: existing.id,
                status: "ASSIGNED",
                notes: historyComment || "Admin called customer and accepted pickup.",
              },
            });
          }

          await prisma.notification.create({
            data: {
              customerId: existing.customerId,
              title: "Pickup Request Accepted ✓",
              message: `Mustafa Mobiles confirmed and accepted your pickup request (${existing.bookingNumber}) for ${existing.brand} ${existing.model}.${historyComment ? ` Note: ${historyComment}` : ""}`,
              type: "BOOKING_UPDATE",
              payload: { bookingId: existing.id, bookingNumber: existing.bookingNumber },
            },
          });
        } else if (normalizedStatus === "DEVICE_PICKED_UP") {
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

          await prisma.notification.create({
            data: {
              customerId: existing.customerId,
              title: "Pickup Request Rejected",
              message: `Your pickup request (${existing.bookingNumber}) for ${existing.brand} ${existing.model} was rejected.${historyComment ? ` Reason: ${historyComment}` : ""}`,
              type: "BOOKING_UPDATE",
              payload: { bookingId: existing.id, bookingNumber: existing.bookingNumber },
            },
          });

          // Handle Pickup Fee Refund if customer had paid pickup fee
          if (existing.pickupFeePaid) {
            try {
              let payment =
                (await prisma.payment.findFirst({
                  where: { bookingId: existing.id, paymentType: "PICKUP_FEE" },
                  include: { refunds: true },
                })) ||
                (await prisma.payment.findFirst({
                  where: { bookingId: existing.id },
                  include: { refunds: true },
                }));

              const resolvedCustomerUpi =
                optUpi(body.customerUpiId) ||
                existing.customerUpiId ||
                payment?.customerUpiId ||
                (payment?.metadata as any)?.customerUpiId ||
      null;

              if (!payment) {
                payment = await prisma.payment.create({
                  data: {
                    paymentNumber: `MM-PAY-${Date.now().toString().slice(-6)}`,
                    paymentType: "PICKUP_FEE",
                    amount: existing.pickupFee || 50,
                    currency: "INR",
                    status: refundImmediate ? "REFUNDED" : "SUCCESS",
                    method: "UPI",
                    customerUpiId: resolvedCustomerUpi,
                    bookingId: existing.id,
                  },
                  include: { refunds: true },
                });
              }

              const existingRefund = await prisma.refund.findFirst({
                where: { paymentId: payment.id },
              });

              if (!existingRefund) {
                const refundRecord = await prisma.refund.create({
                  data: {
                    paymentId: payment.id,
                    bookingId: existing.id,
                    amount: existing.pickupFee || 50,
                    reason: historyComment || "Pickup fee refund on booking cancellation",
                    status: refundImmediate ? "PROCESSED" : "PENDING",
                    gatewayRefundId: refundRefId ? String(refundRefId).trim() : null,
                    customerUpiId: resolvedCustomerUpi,
                    processedAt: refundImmediate ? new Date() : null,
                  },
                });

                if (refundImmediate) {
                  await prisma.payment.update({
                    where: { id: payment.id },
                    data: { status: "REFUNDED" },
                  });

                  await prisma.serviceStatusHistory.create({
                    data: {
                      bookingId: existing.id,
                      status: "CANCELLED",
                      title: `Pickup Fee Refund Completed (₹${existing.pickupFee})`,
                      comment: `Pickup fee of ₹${existing.pickupFee} refunded to customer UPI (${resolvedCustomerUpi || "account"}). Reference: ${
                        refundRefId ? String(refundRefId).trim() : "UPI Payback"
                      }.`,
                      changedBy: admin.name || "Mustafa (Owner)",
                    },
                  });
                } else {
                  await prisma.serviceStatusHistory.create({
                    data: {
                      bookingId: existing.id,
                      status: "CANCELLED",
                      title: `Pickup Fee Refund Initiated (₹${existing.pickupFee})`,
                      comment: `Pickup fee of ₹${existing.pickupFee} will be returned to your original payment method / UPI (${resolvedCustomerUpi || "account"}) within 2 to 3 working days.`,
                      changedBy: admin.name || "Mustafa (Owner)",
                    },
                  });
                }
              }
            } catch (refundErr) {
              console.warn("Could not auto-create refund on cancellation:", refundErr);
            }
          }
        }
      } catch (syncErr) {
        console.warn("Could not sync pickup/delivery sub-table:", syncErr);
      }
    }

    return NextResponse.json({ success: true, booking: updated });
  } catch (error: any) {
    return apiError(error, "Failed to update booking status");
  }
}
