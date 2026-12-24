import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { BadInput, text, optText, num, optUpi, apiError } from "@/lib/validate";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json(
        { error: "Unauthorized: Admin privileges required" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = (await req.json().catch(() => null)) || {};
    const { amount, method, refId, notes, customerUpiId } = body;

    if (!refId || !String(refId).trim()) {
      return NextResponse.json(
        { error: "Send the money first, then enter the UTR / reference number of that transfer." },
        { status: 400 }
      );
    }

    const order = await prisma.productOrder.findFirst({
      where: {
        OR: [{ id }, { orderNumber: id }],
      },
      include: {
        customer: true,
        payments: {
          include: { refunds: true },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const requested = amount === undefined || amount === "" ? null : num(amount, "Refund amount", { min: 1 });
    const refundMethod = method || "UPI / GPay";
    const refundRef = text(String(refId), "UTR / reference number", 40);

    // Only money that was actually received can be refunded
    const payment = order.payments.find((p) => p.status === "SUCCESS" || p.status === "REFUNDED");
    if (!payment) {
      return NextResponse.json({ error: "No received payment to refund on this order." }, { status: 409 });
    }

    if (!["CANCELLED", "REFUND_INITIATED"].includes(order.status)) {
      throw new BadInput("Cancel the order before refunding it.", 409);
    }
    const refundAmount = requested ?? payment.amount;
    if (refundAmount > payment.amount) {
      throw new BadInput(`Refund cannot be more than the ₹${payment.amount} received.`);
    }

    const resolvedUpi =
      optUpi(customerUpiId) ||
      payment?.customerUpiId ||
      null;

    let refund = await prisma.refund.findFirst({
      where: { paymentId: payment.id },
    });

    if (refund?.status === "PROCESSED") {
      throw new BadInput("This payment has already been refunded.", 409);
    }

    if (refund) {
      refund = await prisma.refund.update({
        where: { id: refund.id },
        data: {
          status: "PROCESSED",
          amount: refundAmount,
          gatewayRefundId: refundRef,
          customerUpiId: resolvedUpi,
          processedAt: new Date(),
          reason: notes || `Order refund via ${refundMethod}`,
        },
      });
    } else {
      refund = await prisma.refund.create({
        data: {
          paymentId: payment.id,
          orderId: order.id,
          amount: refundAmount,
          status: "PROCESSED",
          gatewayRefundId: refundRef,
          customerUpiId: resolvedUpi,
          processedAt: new Date(),
          reason: notes || `Order refund via ${refundMethod}`,
        },
      });
    }

    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "REFUNDED",
        customerUpiId: resolvedUpi || payment.customerUpiId,
      },
    });

    await prisma.productOrder.update({
      where: { id: order.id },
      data: {
        status: "REFUNDED",
        notes: `Refunded ₹${refundAmount} via ${refundMethod} (Ref: ${refundRef})`,
      },
    });

    await prisma.notification.create({
      data: {
        customerId: order.customerId,
        title: "Order Refund Completed ✓",
        message: `₹${refundAmount} for order ${order.orderNumber} has been refunded to ${
          resolvedUpi || "your account"
        }. Reference: ${refundRef}.`,
        type: "PAYMENT_UPDATE",
        payload: { orderId: order.id, orderNumber: order.orderNumber, refundRef },
      },
    });

    return NextResponse.json({
      success: true,
      message: `Order refund of ₹${refundAmount} processed successfully.`,
      refund,
      payment,
    });
  } catch (error: any) {
    return apiError(error, "Failed to process the refund");
  }
}
