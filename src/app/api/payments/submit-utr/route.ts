import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { allowAttempt, clientIp } from "@/lib/rate-limit";
import { PaymentStatus, Prisma } from "@prisma/client";
import { readBody, apiError } from "@/lib/validate";

// The customer says "I have paid". Nothing is marked paid until the admin checks the bank.
export async function POST(req: Request) {
  try {
    const { gatewayOrderId, utr } = await readBody(req);
    const reference = String(utr || "").trim();

    if (!gatewayOrderId || !/^\d{12}$/.test(reference)) {
      return NextResponse.json(
        { error: "Enter the 12 digit UTR / reference number shown in your UPI app." },
        { status: 400 }
      );
    }
    if (!(await allowAttempt(`utr:${clientIp(req)}`, 10, 15))) {
      return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
    }

    // Serializable: two requests cannot both claim the same UTR
    const result = await prisma.$transaction(
      async (tx) => {
        const payment = await tx.payment.findFirst({ where: { gatewayOrderId: String(gatewayOrderId) } });
        if (!payment || payment.status !== PaymentStatus.PENDING) {
          return { error: "This payment request is no longer open.", status: 404 };
        }
        const used = await tx.payment.findFirst({
          where: { gatewayPaymentId: reference, id: { not: payment.id }, status: { not: PaymentStatus.FAILED } },
        });
        if (used) {
          return { error: "This UTR number was already submitted.", status: 409 };
        }
        await tx.payment.update({
          where: { id: payment.id },
          data: { gatewayPaymentId: reference, method: "UPI" },
        });
        return { paymentId: payment.id };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ success: true, paymentId: result.paymentId });
  } catch (error: any) {
    return apiError(error, "Could not save your UTR. Please try again.");
  }
}
