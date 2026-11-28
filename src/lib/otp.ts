import crypto from "crypto";

interface OtpEntry {
  phone: string;
  otp: string;
  expiresAt: number;
  verified: boolean;
  verificationToken?: string;
}

// In-memory OTP storage with automatic expiry cleanup
// Uses global to persist across hot reloads in development
declare global {
  var __mm_otp_store: Map<string, OtpEntry> | undefined;
}

const otpStore: Map<string, OtpEntry> = global.__mm_otp_store || new Map<string, OtpEntry>();
if (process.env.NODE_ENV !== "production") {
  global.__mm_otp_store = otpStore;
}

/**
 * Normalizes phone number to 10 digits
 */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits.slice(-10);
}

/**
 * Generates a 6-digit OTP for the given phone number
 */
export function createOtp(rawPhone: string): {
  success: boolean;
  phone: string;
  otp: string;
  expiresInSeconds: number;
} {
  const phone = normalizePhone(rawPhone);
  if (phone.length < 10) {
    throw new Error("Invalid phone number. Must be 10 digits.");
  }

  // Generate 6-digit numeric OTP
  // For easy testing / high reliability: 6 random digits
  const otpNumber = Math.floor(100000 + Math.random() * 900000);
  const otp = otpNumber.toString();

  const expiresInSeconds = 600; // 10 minutes
  const expiresAt = Date.now() + expiresInSeconds * 1000;

  otpStore.set(phone, {
    phone,
    otp,
    expiresAt,
    verified: false,
  });

  return {
    success: true,
    phone,
    otp,
    expiresInSeconds,
  };
}

/**
 * Validates a submitted OTP for a given phone number
 */
export function verifyOtpCode(
  rawPhone: string,
  enteredOtp: string
): {
  success: boolean;
  phone: string;
  verificationToken?: string;
  error?: string;
} {
  const phone = normalizePhone(rawPhone);
  const cleanOtp = enteredOtp.trim();

  const entry = otpStore.get(phone);

  if (!entry) {
    return {
      success: false,
      phone,
      error: "No OTP was requested for this phone number. Please click Send OTP.",
    };
  }

  if (Date.now() > entry.expiresAt) {
    otpStore.delete(phone);
    return {
      success: false,
      phone,
      error: "OTP has expired. Please request a new OTP.",
    };
  }

  if (entry.otp !== cleanOtp) {
    return {
      success: false,
      phone,
      error: "Invalid OTP code. Please enter the 6 digits correctly.",
    };
  }

  // Generate a tamper-proof verification token
  const verificationToken = crypto
    .createHash("sha256")
    .update(`${phone}-${entry.otp}-${Date.now()}-MUSTAFA_MOBILE_VERIFIED`)
    .digest("hex");

  entry.verified = true;
  entry.verificationToken = verificationToken;
  otpStore.set(phone, entry);

  return {
    success: true,
    phone,
    verificationToken,
  };
}

/**
 * Checks whether a phone number was verified
 */
export function isPhoneVerified(rawPhone: string, token?: string): boolean {
  const phone = normalizePhone(rawPhone);
  const entry = otpStore.get(phone);

  if (!entry || !entry.verified) {
    return false;
  }

  if (token && entry.verificationToken && entry.verificationToken !== token) {
    return false;
  }

  return true;
}
