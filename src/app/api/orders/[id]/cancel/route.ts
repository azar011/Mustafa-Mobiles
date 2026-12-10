import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedCustomer } from "@/lib/auth";

const CANCELLABLE_STATUSES = [
  "PENDING_PAYMENT",
  "PAYMENT_COMPLETED",
  "ORDER_CONFIRMED",
  "PROCESSING",
  "PACKED",
  "READY_FOR_PICKUP",
];

const STOCK_DEDUCTED_STATUSES = [
  "ORDER_CONFIRMED",
  "PROCESSING",
  "PACKED",
  "READY_FOR_PICKUP",
];

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const { reason, phone, customerUpiId } = body;

    const customerSession = await getAuthenticatedCustomer();

    const order = await prisma.productOrder.findFirst({
      where: {
        OR: [{ id }, { orderNumber: id }],
      },
      include: {
        customer: true,
        items: true,
        delivery: true,
        payments: {
          include: { refunds: true },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Verify ownership either via session or matching phone
    const cleanPhone = (phone || "").replace(/\D/g, "").slice(-10);
    const ownsBySession =
      Boolean(customerSession) && customerSession!.customerId === order.customerId;
    const ownsByPhone =
      Boolean(cleanPhone) && order.customer.phone.endsWith(cleanPhone);

    if (!ownsBySession && !ownsByPhone) {
      return NextResponse.json(
        { error: "Unauthorized: Only the order owner can cancel this order." },
        { status: 401 }
      );
    }

    if (!CANCELLABLE_STATUSES.includes(order.status)) {
      return NextResponse.json(
        {
          error: `This order cannot be cancelled in its current stage (${order.status.replace(
            /_/g,
            " "
          )}).`,
        },
        { status: 400 }
      );
    }

    const cancelReason =
      reason?.trim() || "Cancelled by customer before delivery";
    const paidPayment = order.payments.find((p) => p.status === "SUCCESS");
    const nextStatus = paidPayment ? "REFUND_INITIATED" : "CANCELLED";

    const result = await prisma.$transaction(async (tx) => {
      const updatedOrder = await tx.productOrder.update({
        where: { id: order.id },
        data: {
          status: nextStatus,
          notes: `Cancelled by Customer: ${cancelReason}`,
        },
      });

      // Restore stock if order had already been confirmed & deducted
      if (STOCK_DEDUCTED_STATUSES.includes(order.status)) {
        for (const item of order.items) {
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
              notes: `Stock restored on customer cancellation of ${order.orderNumber}`,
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

      let refundRecord = null;
      if (paidPayment) {
        const resolvedUpi =
          customerUpiId?.trim() ||
          paidPayment.customerUpiId ||
          (order.customer.phone ? `${order.customer.phone.replace(/\D/g, "")}@upi` : null);

        const existingRefund = await tx.refund.findFirst({
          where: { paymentId: paidPayment.id },
        });

        if (existingRefund) {
          refundRecord = existingRefund;
        } else {
          refundRecord = await tx.refund.create({
            data: {
              paymentId: paidPayment.id,
              orderId: order.id,
              amount: order.totalAmount,
              reason: cancelReason,
              customerUpiId: resolvedUpi,
              status: "PENDING",
            },
          });
        }

        await tx.notification.create({
          data: {
            customerId: order.customerId,
            title: "Order Cancelled • Refund Initiated",
            message: `Your order (${order.orderNumber}) has been cancelled. Refund of ₹${order.totalAmount} to ${
              resolvedUpi || "your UPI account"
            } will be processed within 2-3 working days.`,
            type: "ORDER_UPDATE",
            payload: { orderId: order.id, orderNumber: order.orderNumber },
          },
        });
      } else {
        await tx.notification.create({
          data: {
            customerId: order.customerId,
            title: "Order Cancelled",
            message: `Your order (${order.orderNumber}) has been cancelled. Reason: ${cancelReason}`,
            type: "ORDER_UPDATE",
            payload: { orderId: order.id, orderNumber: order.orderNumber },
          },
        });
      }

      return { updatedOrder, refundRecord };
    });

    return NextResponse.json({
      success: true,
      message: paidPayment
        ? `Order cancelled. Refund of ₹${order.totalAmount} has been initiated.`
        : "Order cancelled successfully.",
      order: result.updatedOrder,
      refund: result.refundRecord,
    });
  } catch (error: any) {
    console.error("Cancel order error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to cancel order" },
      { status: 500 }
    );
  }
}
