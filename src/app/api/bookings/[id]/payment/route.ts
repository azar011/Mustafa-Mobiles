import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isCustomerOwner } from "@/lib/auth";
import { createPaymentOrder } from "@/lib/payment";
import { PaymentType } from "@prisma/client";
import { oneOf, apiError } from "@/lib/validate";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = (await req.json().catch(() => null)) || {};
    const paymentType = body.type || "REPAIR_QUOTATION"; // REPAIR_QUOTATION or PICKUP_FEE

    const booking = await prisma.serviceBooking.findFirst({
      where: {
        OR: [{ id }, { bookingNumber: id }],
      },
      include: {
        customer: true,
        quotation: true,
      },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    if (!(await isCustomerOwner(booking.customer, body.phone))) {
      return NextResponse.json({ error: "Please sign in or track this booking with your mobile number." }, { status: 401 });
    }

    oneOf(paymentType, ["REPAIR_QUOTATION", "PICKUP_FEE"] as const, "payment type");
    if (booking.status === "CANCELLED") {
      return NextResponse.json({ error: "This booking is cancelled, so no payment is due." }, { status: 409 });
    }
    if (paymentType === "REPAIR_QUOTATION" && booking.quotation && booking.quotation.isApproved !== true) {
      return NextResponse.json({ error: "Approve the quotation before paying." }, { status: 409 });
    }

    let amount = 0;
    let pType: PaymentType = PaymentType.REPAIR_QUOTATION;
    let receipt = `${booking.bookingNumber}-PAY`;

    if (paymentType === "PICKUP_FEE") {
      amount = booking.pickupFee;
      pType = PaymentType.PICKUP_FEE;
      receipt = `${booking.bookingNumber}-PICKUP`;
    } else {
      if (!booking.quotation) {
        return NextResponse.json(
          { error: "No repair quotation exists for this booking." },
          { status: 400 }
        );
      }
      amount = booking.quotation.totalAmount;
      pType = PaymentType.REPAIR_QUOTATION;
      receipt = `${booking.bookingNumber}-REPAIR`;
    }

    if (amount <= 0) {
      return NextResponse.json(
        { error: "Invalid payment amount." },
        { status: 400 }
      );
    }

    const open = await prisma.payment.findFirst({
      where: {
        bookingId: booking.id,
        paymentType: pType,
        OR: [{ status: "SUCCESS" }, { status: "PENDING", gatewayPaymentId: { not: null } }],
      },
    });
    if (open) {
      return NextResponse.json(
        { error: open.status === "SUCCESS" ? "This amount is already paid." : "Your UTR is already being verified by the shop." },
        { status: 409 }
      );
    }

    const paymentOrder = await createPaymentOrder({
      amount,
      receipt,
      paymentType: pType,
      bookingId: booking.id,
      notes: {
        bookingNumber: booking.bookingNumber,
        customerName: booking.customer.name,
        paymentFor: paymentType,
      },
    });

    return NextResponse.json({ success: true, paymentOrder: { ...paymentOrder, paymentType: pType } });
  } catch (error: any) {
    return apiError(error, "Failed to generate payment request");
  }
}
