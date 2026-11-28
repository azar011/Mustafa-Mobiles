import { NextResponse } from "next/server";
import { getAuthenticatedCustomer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: Request) {
  try {
    const session = await getAuthenticatedCustomer();
    if (!session?.customerId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { name, email, phone } = body;

    const data: any = {};
    if (name?.trim()) data.name = name.trim();
    if (email?.trim()) data.email = email.trim().toLowerCase();
    if (phone?.trim()) {
      const cleanPhone = phone.trim().replace(/\D/g, "").slice(-10);
      if (cleanPhone.length === 10) data.phone = cleanPhone;
    }

    const updated = await prisma.customer.update({
      where: { id: session.customerId },
      data,
    });

    return NextResponse.json({ success: true, customer: updated });
  } catch (error: any) {
    console.error("Update customer error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update profile." },
      { status: 500 }
    );
  }
}
