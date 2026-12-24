import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, pinTag, signCustomerToken, verifyPassword } from "@/lib/auth";
import { allowAttempt, clearAttempts, clientIp } from "@/lib/rate-limit";
import { readBody, text, mobile, optEmail, apiError } from "@/lib/validate";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  try {
    const { phone, name, email, pin, mode } = await readBody(req);
    const cleanPhone = mobile(phone);
    const cleanPin = String(pin || "");

    if (!/^\d{4,6}$/.test(cleanPin)) return fail("Enter your 4 to 6 digit PIN.", 400);
    const cleanName = mode === "SIGNUP" ? text(name, "Full name", 80) : "";
    const cleanEmail = mode === "SIGNUP" ? optEmail(email) : null;

    // Two limits: per caller, and per number so changing IP does not give unlimited guesses
    const ipKey = `pin:${cleanPhone}:${clientIp(req)}`;
    const phoneKey = `pin-phone:${cleanPhone}`;
    if (!(await allowAttempt(ipKey, 5, 15)) || !(await allowAttempt(phoneKey, 20, 60))) {
      return fail("Too many wrong attempts. Please try again after some time.", 429);
    }

    // One PIN per mobile number, kept on the User row
    const user = await prisma.user.findUnique({ where: { phone: cleanPhone }, include: { customerProfile: true } });
    if (user && user.role !== "CUSTOMER") return fail("This number cannot be used for a customer account.", 403);

    let customer = user?.customerProfile || null;
    let currentHash = user?.passwordHash || "";

    if (mode === "SIGNUP") {
      if (user?.passwordHash) return fail("This number already has an account. Please sign in.", 409);

      const passwordHash = await hashPassword(cleanPin);
      currentHash = passwordHash;
      customer = await prisma.$transaction(async (tx) => {
        const account = user
          ? await tx.user.update({ where: { id: user.id }, data: { passwordHash, name: cleanName } })
          : await tx.user.create({ data: { phone: cleanPhone, name: cleanName, passwordHash } });
        if (customer) return customer;

        // Earlier guest orders are NOT attached: without OTP we cannot prove who owns this number,
        // and they carry addresses. They stay reachable by order number on the Track page.
        return tx.customer.create({
          data: { userId: account.id, phone: cleanPhone, name: cleanName, email: cleanEmail },
        });
      });
    } else {
      if (!user?.passwordHash || !(await verifyPassword(cleanPin, user.passwordHash)) || !customer) {
        return fail("Mobile number or PIN is wrong. New here? Create an account.", 401);
      }
    }

    await clearAttempts(ipKey);
    await clearAttempts(phoneKey);

    const token = signCustomerToken({
      customerId: customer.id,
      userId: customer.userId || undefined,
      phone: customer.phone,
      name: customer.name,
      pinTag: pinTag(currentHash),
    });
    const response = NextResponse.json({
      success: true,
      isNewAccount: mode === "SIGNUP",
      customer: { id: customer.id, name: customer.name, phone: customer.phone, email: customer.email },
    });
    response.cookies.set("mm_customer_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
    });
    return response;
  } catch (error: any) {
    return apiError(error, "Failed to sign in. Please try again.");
  }
}
