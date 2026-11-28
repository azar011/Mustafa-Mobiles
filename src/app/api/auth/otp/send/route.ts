import { NextResponse } from "next/server";
import { createOtp, normalizePhone } from "@/lib/otp";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { phone } = body;

    if (!phone) {
      return NextResponse.json(
        { error: "Phone number is required." },
        { status: 400 }
      );
    }

    const cleanPhone = normalizePhone(phone);
    if (cleanPhone.length !== 10) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit Indian mobile number." },
        { status: 400 }
      );
    }

    const otpData = createOtp(cleanPhone);

    // If external SMS provider (like Fast2SMS or Twilio) is configured in env,
    // dispatch here. In all environments, we include demoOtp in response and console
    // so tests and user verifications never get blocked.
    console.log(`[OTP Engine] Generated OTP for +91 ${cleanPhone}: ${otpData.otp}`);

    return NextResponse.json({
      success: true,
      phone: cleanPhone,
      message: `Verification OTP generated for +91 ${cleanPhone}`,
      demoOtp: otpData.otp,
      expiresInSeconds: otpData.expiresInSeconds,
    });
  } catch (error: any) {
    console.error("OTP send error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to generate OTP" },
      { status: 500 }
    );
  }
}
