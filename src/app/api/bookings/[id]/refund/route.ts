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
    const { amount, method, refId, notes } = body;

    if (!refId || !String(refId).trim()) {
      return NextResponse.json(
        { error: "Send the money first, then enter the UTR / reference number of that transfer." },
        { status: 400 }
      );
    }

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

    const requested = amount === undefined || amount === "" ? null : num(amount, "Refund amount", { min: 1 });
    const paybackMethod = method || "UPI / GPay";
    const paybackRef = text(String(refId), "UTR / reference number", 40);

    // Only money that was actually received can be paid back
    const received = booking.payments.filter((p) => p.status === "SUCCESS" || p.status === "REFUNDED");
    const payment = received.find((p) => p.paymentType === "PICKUP_FEE") || received[0];
    if (!payment) {
      return NextResponse.json({ error: "No received payment to refund on this booking." }, { status: 409 });
    }

    const paybackAmount = requested ?? Math.min(booking.pickupFee || payment.amount, payment.amount);
    if (paybackAmount > payment.amount) {
      throw new BadInput(`Refund cannot be more than the ₹${payment.amount} received.`);
    }

    const resolvedCustomerUpi =
      optUpi(body.customerUpiId) ||
      booking.customerUpiId ||
      payment?.customerUpiId ||
      (payment?.metadata as any)?.customerUpiId ||
      null;

    // Find or create refund record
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
    return apiError(error, "Failed to process the refund");
  }
}
