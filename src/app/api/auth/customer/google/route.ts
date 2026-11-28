import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { signCustomerToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, name, phone, googleId } = body;

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "A valid Google account email is required." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name?.trim() || cleanEmail.split("@")[0];

    // Find customer by email or phone
    let customer = await prisma.customer.findFirst({
      where: {
        OR: [
          { email: cleanEmail },
          phone ? { phone: phone.trim().replace(/\D/g, "").slice(-10) } : undefined,
        ].filter(Boolean) as any,
      },
    });

    if (!customer) {
      // Generate clean 10-digit number if none provided (e.g. standard Google sign-in)
      const cleanPhone = phone
        ? phone.trim().replace(/\D/g, "").slice(-10)
        : `98${Math.floor(10000000 + Math.random() * 90000000)}`;

      customer = await prisma.customer.create({
        data: {
          email: cleanEmail,
          name: cleanName,
          phone: cleanPhone,
          isGuest: false,
        },
      });
    } else {
      // Update existing customer record with latest Google profile info
      customer = await prisma.customer.update({
        where: { id: customer.id },
        data: {
          name: cleanName || customer.name,
          email: cleanEmail,
        },
      });
    }

    // Sign 30-day session token
    const token = signCustomerToken({
      customerId: customer.id,
      userId: customer.userId || undefined,
      phone: customer.phone,
      name: customer.name,
    });

    const response = NextResponse.json({
      success: true,
      message: "Successfully signed in with Google! ✓",
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
      },
    });

    response.cookies.set("mm_customer_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30, // 30 days
      path: "/",
    });

    return response;
  } catch (error: any) {
    console.error("Google customer authentication error:", error);
    return NextResponse.json(
      { error: "Failed to authenticate with Google. Please try again." },
      { status: 500 }
    );
  }
}
