import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { OrderStatus } from "@prisma/client";

const STOCK_DEDUCTED_STATUSES: string[] = [
  "ORDER_CONFIRMED",
  "PROCESSING",
  "PACKED",
  "READY_FOR_PICKUP",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const order = await prisma.productOrder.findFirst({
      where: {
        OR: [{ id }, { orderNumber: id }],
      },
      include: {
        customer: true,
        address: true,
        items: { include: { product: true } },
        delivery: { include: { staff: true } },
        payments: {
          include: { refunds: true },
          orderBy: { createdAt: "desc" },
        },
        refunds: { orderBy: { createdAt: "desc" } },
        coupon: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({ order });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch order" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthenticatedAdmin(true);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { status, deliveryStaffId, notes, reason } = await req.json();

    const order = await prisma.productOrder.findUnique({
      where: { id },
      include: {
        customer: true,
        delivery: true,
        items: true,
        payments: { include: { refunds: true }, orderBy: { createdAt: "desc" } },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const targetStatus = status as OrderStatus | undefined;
    const paidPayment = order.payments.find((p) => p.status === "SUCCESS");
    const isCancelling =
      targetStatus === "CANCELLED" || targetStatus === "REFUND_INITIATED";

    const finalStatus: OrderStatus | undefined =
      isCancelling && paidPayment ? "REFUND_INITIATED" : targetStatus;

    const updated = await prisma.$transaction(async (tx) => {
      const updatedOrder = await tx.productOrder.update({
        where: { id },
        data: {
          status: finalStatus || undefined,
          notes:
            notes !== undefined
              ? notes
              : reason
              ? `Rejected / Cancelled by Admin: ${reason}`
              : undefined,
        },
        include: { items: true, customer: true },
      });

      // Deduct inventory once when admin confirms & places the order
      if (
        finalStatus === "ORDER_CONFIRMED" &&
        !STOCK_DEDUCTED_STATUSES.includes(order.status)
      ) {
        for (const item of updatedOrder.items) {
          const prod = await tx.product.findUnique({
            where: { id: item.productId },
            select: { stock: true },
          });
          const prevStock = prod?.stock ?? 0;
          const nextStock = Math.max(0, prevStock - item.quantity);

          await tx.product.update({
            where: { id: item.productId },
            data: { stock: nextStock },
          });

          await tx.inventory.create({
            data: {
              productId: item.productId,
              changeType: "SALE",
              quantityChange: -item.quantity,
              previousStock: prevStock,
              newStock: nextStock,
              notes: `Confirmed in Order ${order.orderNumber}`,
            },
          });
        }

        if (!order.delivery) {
          await tx.delivery.create({
            data: {
              orderId: order.id,
              deliveryType: order.deliveryType,
              status: "PENDING",
              trackingNotes: "Admin called customer and confirmed order for delivery.",
            },
          });
        }

        await tx.notification.create({
          data: {
            customerId: order.customerId,
            title: "Order Confirmed & Placed ✓",
            message: `Admin confirmed your order (${order.orderNumber}) after calling +91 ${order.customer.phone}. Your order is now being prepared.`,
            type: "ORDER_UPDATE",
            payload: { orderId: order.id, orderNumber: order.orderNumber },
          },
        });
      }

      // Restore inventory & create pending refund when cancelled/rejected
      if (isCancelling && !["CANCELLED", "REFUND_INITIATED", "REFUNDED"].includes(order.status)) {
        if (STOCK_DEDUCTED_STATUSES.includes(order.status)) {
          for (const item of updatedOrder.items) {
            const prod = await tx.product.findUnique({
              where: { id: item.productId },
              select: { stock: true },
            });
            const prevStock = prod?.stock ?? 0;
            const nextStock = prevStock + item.quantity;

            await tx.product.update({
              where: { id: item.productId },
              data: { stock: nextStock },
            });

            await tx.inventory.create({
              data: {
                productId: item.productId,
                changeType: "RETURN",
                quantityChange: item.quantity,
                previousStock: prevStock,
                newStock: nextStock,
                notes: `Stock restored on cancellation of ${order.orderNumber}`,
              },
            });
          }
        }

        if (order.delivery) {
          await tx.delivery.update({
            where: { id: order.delivery.id },
            data: { status: "CANCELLED" },
          });
        }

        const cancelReason =
          reason || notes || "Order cancelled after admin confirmation call.";

        if (paidPayment) {
          const existingRefund = await tx.refund.findFirst({
            where: { paymentId: paidPayment.id },
          });

          const customerUpi =
            paidPayment.customerUpiId ||
            (order.customer.phone ? `${order.customer.phone.replace(/\D/g, "")}@upi` : null);

          if (!existingRefund) {
            await tx.refund.create({
              data: {
                paymentId: paidPayment.id,
                orderId: order.id,
                amount: order.totalAmount,
                reason: cancelReason,
                customerUpiId: customerUpi,
                status: "PENDING",
              },
            });
          }

          await tx.notification.create({
            data: {
              customerId: order.customerId,
              title: "Order Cancelled • Refund Initiated",
              message: `Order ${order.orderNumber} was cancelled (${cancelReason}). Refund of ₹${order.totalAmount} to ${customerUpi || "your UPI"} will be processed in 2-3 working days.`,
              type: "ORDER_UPDATE",
              payload: { orderId: order.id, orderNumber: order.orderNumber },
            },
          });
        } else {
          await tx.notification.create({
            data: {
              customerId: order.customerId,
              title: "Order Cancelled",
              message: `Order ${order.orderNumber} was cancelled. Reason: ${cancelReason}`,
              type: "ORDER_UPDATE",
              payload: { orderId: order.id, orderNumber: order.orderNumber },
            },
          });
        }
      }

      // Delivery assignment
      if (deliveryStaffId) {
        if (order.delivery) {
          await tx.delivery.update({
            where: { id: order.delivery.id },
            data: {
              staffId: deliveryStaffId,
              status: "ASSIGNED",
            },
          });
        } else {
          await tx.delivery.create({
            data: {
              orderId: order.id,
              staffId: deliveryStaffId,
              deliveryType: order.deliveryType,
              status: "ASSIGNED",
            },
          });
        }
      }

      return updatedOrder;
    });

    return NextResponse.json({ success: true, order: updated });
  } catch (error: any) {
    console.error("Update order error:", error);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}
