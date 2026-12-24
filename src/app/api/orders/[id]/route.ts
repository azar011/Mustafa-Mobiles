import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { OrderStatus } from "@prisma/client";
import { BadInput, readBody, optText, oneOf, apiError } from "@/lib/validate";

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
    if (!(await getAuthenticatedAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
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

class OutOfStock extends Error {}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await readBody(req);
    const { status } = body;
    const deliveryStaffId = optText(body.deliveryStaffId, "Staff");
    const notes = body.notes === undefined ? undefined : optText(body.notes, "Notes", 500);
    const reason = optText(body.reason, "Reason", 500);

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

    const finalStatus: OrderStatus | undefined = isCancelling
      ? paidPayment ? "REFUND_INITIATED" : "CANCELLED"
      : targetStatus;

    if (targetStatus) oneOf(targetStatus, Object.values(OrderStatus), "order status");
    if (targetStatus && targetStatus !== order.status) {
      // closed orders stay closed; money already returned is only recorded by the refund screen
      if (["CANCELLED", "REFUND_INITIATED", "REFUNDED"].includes(order.status)) {
        throw new BadInput("This order is closed and its status cannot be changed.", 409);
      }
      if (targetStatus === "REFUNDED") throw new BadInput("Use Process Refund to record a refund.", 409);
      if (order.status === "DELIVERED" && !isCancelling) {
        throw new BadInput("A delivered order can only be cancelled for a return.", 409);
      }
    }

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
        finalStatus &&
        STOCK_DEDUCTED_STATUSES.includes(finalStatus) &&
        !STOCK_DEDUCTED_STATUSES.includes(order.status)
      ) {
        for (const item of updatedOrder.items) {
          // Decrement only if enough is left, in one statement, so two confirmations cannot both win
          const { count } = await tx.product.updateMany({
            where: { id: item.productId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (!count) throw new OutOfStock(item.productName);

          const prod = await tx.product.findUniqueOrThrow({
            where: { id: item.productId },
            select: { stock: true },
          });
          const nextStock = prod.stock;
          const prevStock = nextStock + item.quantity;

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
      null;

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
    if (error instanceof OutOfStock) {
      return NextResponse.json(
        { error: `"${error.message}" is out of stock. Cancel the order to refund the customer.` },
        { status: 409 }
      );
    }
    return apiError(error, "Failed to update order");
  }
}
