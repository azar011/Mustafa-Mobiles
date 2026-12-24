import { NextResponse } from "next/server";
import { verifyPaymentSignature } from "@/lib/payment";
import { readBody, text, optText, apiError } from "@/lib/validate";

export async function POST(req: Request) {
  try {
    const body = await readBody(req);
    const { gatewayOrderId, gatewayPaymentId, gatewaySignature, method } = body;

    if (!gatewayOrderId || !gatewayPaymentId || !gatewaySignature) {
      return NextResponse.json(
        { error: "Missing required payment verification parameters." },
        { status: 400 }
      );
    }

    const result = await verifyPaymentSignature({
      gatewayOrderId: text(gatewayOrderId, "Order reference", 100),
      gatewayPaymentId: text(gatewayPaymentId, "Payment reference", 100),
      gatewaySignature: text(gatewaySignature, "Signature", 200),
      method: optText(method, "Method", 30) || "UPI",
    });

    if (!result.verified) {
      return NextResponse.json(
        { error: result.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: result.message,
      paymentId: result.paymentId,
    });
  } catch (error: any) {
    return apiError(error, "Internal payment verification error");
  }
}
