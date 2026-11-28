import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payments = await prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        booking: {
          include: { customer: true },
        },
        order: {
          include: { customer: true },
        },
        refunds: true,
      },
    });

    return NextResponse.json({ payments });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch payments" }, { status: 500 });
  }
}
