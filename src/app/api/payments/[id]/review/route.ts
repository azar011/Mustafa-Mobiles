import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { markPaymentSuccess } from "@/lib/payment";
import { PaymentStatus } from "@prisma/client";
import { readBody, apiError } from "@/lib/validate";

// Admin checks the bank statement, then approves or rejects the customer's UTR
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { action } = await readBody(req);
    if (action !== "approve" && action !== "reject") {
      return NextResponse.json({ error: "Invalid action." }, { status: 400 });
    }

    const payment = await prisma.payment.findUnique({ where: { id }, include: { order: true, booking: true } });
    if (!payment || payment.status !== PaymentStatus.PENDING || !payment.gatewayPaymentId) {
      return NextResponse.json({ error: "No UTR is waiting for review on this payment." }, { status: 409 });
    }

    const metadata = {
      ...(payment.metadata && typeof payment.metadata === "object" ? (payment.metadata as object) : {}),
      reviewedBy: admin.name,
      reviewedAt: new Date().toISOString(),
    };

    if (action === "approve") {
      const changed = await markPaymentSuccess(payment.id, { metadata });
      if (!changed) {
        return NextResponse.json({ error: "Payment was already processed." }, { status: 409 });
      }
    } else {
      const { count } = await prisma.payment.updateMany({
        where: { id, status: PaymentStatus.PENDING },
        data: { status: PaymentStatus.FAILED, metadata },
      });
      if (!count) {
        return NextResponse.json({ error: "Payment was already processed." }, { status: 409 });
      }
      const customerId = payment.order?.customerId || payment.booking?.customerId;
      if (customerId) {
        await prisma.notification.create({
          data: {
            customerId,
            title: "Payment Not Found",
            message: `We could not find UTR ${payment.gatewayPaymentId} for ₹${payment.amount} in our bank. Please check the number and submit again, or contact the shop.`,
            type: "PAYMENT_UPDATE",
          },
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return apiError(error, "Could not update this payment.");
  }
}
