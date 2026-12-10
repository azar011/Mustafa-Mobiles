import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { signCustomerToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { phone, name, email, mode = "AUTO" } = await req.json();

    const cleanedPhone = (phone || "").trim().replace(/\D/g, "").slice(-10);
    if (cleanedPhone.length !== 10) {
      return NextResponse.json(
        { error: "A valid 10-digit mobile number is required" },
        { status: 400 }
      );
    }

    const cleanName = name?.trim() || "";
    const cleanEmail = email?.trim().toLowerCase() || null;

    let customer = null;
    let isNewAccount = false;

    if (mode === "SIGNIN") {
      // Sign In: match by phone + name (if provided), otherwise phone
      if (cleanName) {
        customer = await prisma.customer.findFirst({
          where: {
            phone: cleanedPhone,
            name: { equals: cleanName, mode: "insensitive" },
          },
        });
      }
      if (!customer && !cleanName) {
        customer = await prisma.customer.findFirst({
          where: { phone: cleanedPhone },
          orderBy: { createdAt: "desc" },
        });
      }

      if (!customer) {
        return NextResponse.json(
          {
            error: cleanName
              ? "No account found with that name and mobile number. Please switch to Sign Up."
              : "No account found for this mobile number. Please switch to Sign Up.",
          },
          { status: 404 }
        );
      }
    } else {
      // SIGNUP or AUTO: if both number & name already exist, log in; otherwise create a new account
      if (cleanName) {
        customer = await prisma.customer.findFirst({
          where: {
            phone: cleanedPhone,
            name: { equals: cleanName, mode: "insensitive" },
          },
        });
      } else {
        customer = await prisma.customer.findFirst({
          where: { phone: cleanedPhone },
          orderBy: { createdAt: "desc" },
        });
      }

      if (!customer) {
        if (mode === "SIGNUP" && !cleanName) {
          return NextResponse.json(
            { error: "Full name is required to create a new account." },
            { status: 400 }
          );
        }
        customer = await prisma.customer.create({
          data: {
            phone: cleanedPhone,
            name: cleanName || `Customer ${cleanedPhone.slice(-4)}`,
            email: cleanEmail,
          },
        });
        isNewAccount = true;
      } else if (cleanEmail && !customer.email) {
        customer = await prisma.customer.update({
          where: { id: customer.id },
          data: { email: cleanEmail },
        });
      }
    }

    const token = signCustomerToken({
      customerId: customer.id,
      userId: customer.userId || undefined,
      phone: customer.phone,
      name: customer.name,
    });

    const response = NextResponse.json({
      success: true,
      isNewAccount,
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
