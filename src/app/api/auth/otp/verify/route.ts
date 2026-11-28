import { NextResponse } from "next/server";
import { verifyOtpCode, normalizePhone } from "@/lib/otp";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { phone, otp } = body;

    if (!phone || !otp) {
      return NextResponse.json(
        { error: "Both phone number and 6-digit OTP code are required." },
        { status: 400 }
      );
    }

    const cleanPhone = normalizePhone(phone);
    const result = verifyOtpCode(cleanPhone, String(otp));

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || "OTP verification failed." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      verified: true,
      phone: cleanPhone,
      verificationToken: result.verificationToken,
      message: "Mobile number verified successfully! ✓",
    });
  } catch (error: any) {
    console.error("OTP verify error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to verify OTP" },
      { status: 500 }
    );
  }
}
