import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const reviews = await prisma.review.findMany({
      where: { isApproved: true },
      orderBy: { createdAt: "desc" },
      include: { customer: true },
    });
    return NextResponse.json({ reviews });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch reviews" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { name, phone, rating, title, comment } = await req.json();

    if (!name || !phone || !rating || !comment) {
      return NextResponse.json({ error: "Name, phone, rating, and review comments are required." }, { status: 400 });
    }

    const cleanedPhone = phone.trim().replace(/\D/g, "").slice(-10);

    let customer = await prisma.customer.findFirst({
      where: { phone: cleanedPhone },
    });

    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          name: name.trim(),
          phone: cleanedPhone,
        },
      });
    }

    const review = await prisma.review.create({
      data: {
        customerId: customer.id,
        rating: Math.min(5, Math.max(1, Number(rating))),
        title,
        comment,
        isApproved: true,
      },
    });

    return NextResponse.json({ success: true, review });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to submit review" }, { status: 500 });
  }
}
