import { NextResponse } from "next/server";
import { verifyPaymentSignature, createPaymentOrder } from "@/lib/payment";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { gatewayOrderId, gatewayPaymentId, gatewaySignature, method, customerUpiId, upiId } = body;

    if (!gatewayOrderId || !gatewayPaymentId || !gatewaySignature) {
      return NextResponse.json(
        { error: "Missing required payment verification parameters." },
        { status: 400 }
      );
    }

    const result = await verifyPaymentSignature({
      gatewayOrderId,
      gatewayPaymentId,
      gatewaySignature,
      method: method || "UPI",
      customerUpiId: (customerUpiId || upiId || "").trim() || undefined,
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
    console.error("Payment verify endpoint error:", error);
    return NextResponse.json({ error: "Internal payment verification error" }, { status: 500 });
  }
}
