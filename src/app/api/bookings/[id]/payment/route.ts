import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createPaymentOrder } from "@/lib/payment";
import { PaymentType } from "@prisma/client";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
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

    let amount = 0;
    let pType: PaymentType = PaymentType.REPAIR_QUOTATION;
    let receipt = `${booking.bookingNumber}-PAY`;

    if (paymentType === "PICKUP_FEE") {
      amount = booking.pickupFee || 50;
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

    return NextResponse.json({ success: true, paymentOrder });
  } catch (error: any) {
    console.error("Booking payment generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate payment request" },
      { status: 500 }
    );
  }
}
