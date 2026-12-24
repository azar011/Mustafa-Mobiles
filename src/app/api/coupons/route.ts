import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isCouponUsable } from "@/lib/coupon";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { BadInput, readBody, text, optText, num, oneOf, apiError } from "@/lib/validate";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get("code");

    if (code) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: code.trim().toUpperCase() },
      });

      if (!coupon || !isCouponUsable(coupon)) {
        return NextResponse.json({ error: "Invalid or expired coupon code." }, { status: 404 });
      }
      return NextResponse.json({ coupon });
    }

    if (!(await getAuthenticatedAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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

    const body = await readBody(req);
    const code = text(body.code, "Coupon code", 30).toUpperCase();
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) throw new BadInput("Coupon code: 3 to 30 letters or numbers, no spaces.");
    const discountType = oneOf(body.discountType || "PERCENTAGE", ["PERCENTAGE", "FIXED"] as const, "discount type");
    const discountValue = num(body.discountValue, "Discount", { min: 1, max: discountType === "PERCENTAGE" ? 100 : 100_000 });
    const endDate = new Date(text(body.endDate, "End date", 40));
    if (Number.isNaN(endDate.getTime())) throw new BadInput("Enter a valid end date.");
    // a date without a time means "usable until the end of that day"
    if (body.endDate.length === 10) endDate.setUTCHours(23, 59, 59, 999);
    if (endDate < new Date()) throw new BadInput("End date is already over.");

    const coupon = await prisma.coupon.create({
      data: {
        code,
        description: optText(body.description, "Description", 300),
        discountType,
        discountValue,
        minOrderAmount: num(body.minOrderAmount || 0, "Minimum order"),
        maxDiscount: body.maxDiscount ? num(body.maxDiscount, "Maximum discount", { min: 1 }) : null,
        endDate,
        usageLimit: body.usageLimit ? num(body.usageLimit, "Usage limit", { min: 1, int: true }) : null,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, coupon });
  } catch (error: any) {
    return apiError(error, "Failed to create coupon");
  }
}
