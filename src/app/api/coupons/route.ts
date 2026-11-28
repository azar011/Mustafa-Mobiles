import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get("code");

    if (code) {
      const coupon = await prisma.coupon.findFirst({
        where: {
          code: code.trim().toUpperCase(),
          isActive: true,
          endDate: { gte: new Date() },
        },
      });

      if (!coupon) {
        return NextResponse.json({ error: "Invalid or expired coupon code." }, { status: 404 });
      }
      return NextResponse.json({ coupon });
    }

    const coupons = await prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ coupons });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch coupons" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { code, description, discountType, discountValue, minOrderAmount, maxDiscount, endDate, usageLimit } = body;

    if (!code || !discountValue || !endDate) {
      return NextResponse.json({ error: "Code, discount value, and end date are required." }, { status: 400 });
    }

    const coupon = await prisma.coupon.create({
      data: {
        code: code.trim().toUpperCase(),
        description,
        discountType: discountType || "PERCENTAGE",
        discountValue: Number(discountValue),
        minOrderAmount: Number(minOrderAmount || 0),
        maxDiscount: maxDiscount ? Number(maxDiscount) : null,
        endDate: new Date(endDate),
        usageLimit: usageLimit ? Number(usageLimit) : null,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, coupon });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to create coupon" }, { status: 500 });
  }
}
