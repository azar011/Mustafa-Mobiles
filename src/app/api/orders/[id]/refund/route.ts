import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthenticatedAdmin(true);
    if (!admin) {
      return NextResponse.json(
        { error: "Unauthorized: Admin privileges required" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const { amount, method, refId, notes, customerUpiId } = body;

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

    const refundAmount = Number(amount) || order.totalAmount;
    const refundMethod = method || "UPI / GPay";
    const refundRef = refId
      ? String(refId).trim()
      : `ORD-REF-${Date.now().toString().slice(-6)}`;

    let payment =
      order.payments.find((p) => p.status === "SUCCESS" || p.status === "REFUNDED") ||
      order.payments[0];

    const resolvedUpi =
      customerUpiId?.trim() ||
      payment?.customerUpiId ||
      (order.customer?.phone ? `${order.customer.phone.replace(/\D/g, "")}@upi` : null);

    if (!payment) {
      payment = await prisma.payment.create({
        data: {
          paymentNumber: `MM-PAY-${Date.now().toString().slice(-6)}`,
          paymentType: "PRODUCT_ORDER",
          amount: refundAmount,
          currency: "INR",
          status: "SUCCESS",
          method: refundMethod,
          customerUpiId: resolvedUpi,
          orderId: order.id,
        },
        include: { refunds: true },
      });
    }

    let refund = await prisma.refund.findFirst({
      where: { paymentId: payment.id },
    });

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
    console.error("Order refund error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to process order refund" },
      { status: 500 }
    );
  }
}
