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
    const { amount, method, refId, notes } = body;

    const booking = await prisma.serviceBooking.findFirst({
      where: {
        OR: [{ id }, { bookingNumber: id }],
      },
      include: {
        customer: true,
        payments: {
          include: { refunds: true },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    const paybackAmount = Number(amount) || booking.pickupFee || 50;
    const paybackMethod = method || "UPI / GPay";
    const paybackRef = refId ? String(refId).trim() : `UPI-${Date.now().toString().slice(-6)}`;

    // Find or create primary payment record for this pickup fee
    let payment =
      booking.payments.find((p) => p.paymentType === "PICKUP_FEE") ||
      booking.payments[0];

    const resolvedCustomerUpi =
      body.customerUpiId?.trim() ||
      booking.customerUpiId ||
      payment?.customerUpiId ||
      (payment?.metadata as any)?.customerUpiId ||
      (booking.customer?.phone ? `${booking.customer.phone.replace(/\D/g, "")}@upi` : null);

    if (!payment) {
      payment = await prisma.payment.create({
        data: {
          paymentNumber: `MM-PAY-${Date.now().toString().slice(-6)}`,
          paymentType: "PICKUP_FEE",
          amount: paybackAmount,
          currency: "INR",
          status: "SUCCESS",
          method: paybackMethod,
          customerUpiId: resolvedCustomerUpi,
          bookingId: booking.id,
        },
        include: { refunds: true },
      });
    }

    // Find or create refund record
    let refund = await prisma.refund.findFirst({
      where: { paymentId: payment.id },
    });

    if (refund) {
      refund = await prisma.refund.update({
        where: { id: refund.id },
        data: {
          status: "PROCESSED",
          amount: paybackAmount,
          gatewayRefundId: paybackRef,
          customerUpiId: resolvedCustomerUpi,
          processedAt: new Date(),
          reason: notes || `Pickup fee payback via ${paybackMethod}`,
        },
      });
    } else {
      refund = await prisma.refund.create({
        data: {
          paymentId: payment.id,
          bookingId: booking.id,
          amount: paybackAmount,
          status: "PROCESSED",
          gatewayRefundId: paybackRef,
          customerUpiId: resolvedCustomerUpi,
          processedAt: new Date(),
          reason: notes || `Pickup fee payback via ${paybackMethod}`,
        },
      });
    }

    // Mark payment status as REFUNDED
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "REFUNDED",
        customerUpiId: resolvedCustomerUpi || payment.customerUpiId,
      },
    });

    // Also update booking customerUpiId if not set
    if (!booking.customerUpiId && resolvedCustomerUpi) {
      await prisma.serviceBooking.update({
        where: { id: booking.id },
        data: { customerUpiId: resolvedCustomerUpi },
      });
    }

    // Record audit trail in ServiceStatusHistory
    await prisma.serviceStatusHistory.create({
      data: {
        bookingId: booking.id,
        status: booking.status,
        title: `Pickup Fee Payback Completed (₹${paybackAmount})`,
        comment: `₹${paybackAmount} paid back to customer UPI (${resolvedCustomerUpi || "account"}) via ${paybackMethod}. Reference: ${paybackRef}${
          notes ? ` • Note: ${notes}` : ""
        }.`,
        changedBy: admin.name || "Mustafa (Owner)",
      },
    });

    return NextResponse.json({
      success: true,
      message: `Pickup fee of ₹${paybackAmount} recorded as refunded.`,
      refund,
      payment,
    });
  } catch (error: any) {
    console.error("Process refund error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to process payback" },
      { status: 500 }
    );
  }
}
