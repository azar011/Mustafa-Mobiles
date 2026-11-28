import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { signCustomerToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { phone, name, email } = await req.json();

    if (!phone || phone.trim().length < 10) {
      return NextResponse.json(
        { error: "A valid 10-digit mobile number is required" },
        { status: 400 }
      );
    }

    const cleanedPhone = phone.trim().replace(/\D/g, "").slice(-10);

    // Upsert customer
    let customer = await prisma.customer.findFirst({
      where: { phone: cleanedPhone },
    });

    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          phone: cleanedPhone,
          name: name?.trim() || `Customer ${cleanedPhone.slice(-4)}`,
          email: email?.trim().toLowerCase() || null,
        },
      });
    } else if (name || email) {
      customer = await prisma.customer.update({
        where: { id: customer.id },
        data: {
          name: name ? name.trim() : customer.name,
          email: email ? email.trim().toLowerCase() : customer.email,
        },
      });
    }

    const token = signCustomerToken({
      customerId: customer.id,
      userId: customer.userId || undefined,
      phone: customer.phone,
      name: customer.name,
    });

    const response = NextResponse.json({
      success: true,
      customer: {
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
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
    console.error("Customer login error:", error);
    return NextResponse.json({ error: "Failed to authenticate customer" }, { status: 500 });
  }
}
