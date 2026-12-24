import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { allowAttempt, clientIp } from "@/lib/rate-limit";
import { BadInput, readBody, text, optText, num, mobile, apiError } from "@/lib/validate";

export async function GET() {
  try {
    const reviews = await prisma.review.findMany({
      where: { isApproved: true },
      orderBy: { createdAt: "desc" },
      include: { customer: true },
    });
    const isAdmin = Boolean(await getAuthenticatedAdmin());
    return NextResponse.json({
      reviews: isAdmin ? reviews : reviews.map((r) => ({ ...r, customer: { name: r.customer.name } })),
    });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch reviews" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await readBody(req);
    const name = text(body.name, "Name", 60);
    const phone = mobile(body.phone);
    const rating = num(body.rating, "Rating", { min: 1, max: 5, int: true });
    const comment = text(body.comment, "Review", 1000);
    const title = optText(body.title, "Title", 100) || null;
    if (!(await allowAttempt(`review:${clientIp(req)}`, 3, 60))) {
      throw new BadInput("Too many reviews from this connection. Please try later.", 429);
    }

    // the name must match too, so nobody can post under another customer's name by knowing the number
    const customer =
      (await prisma.customer.findFirst({ where: { phone, name: { equals: name, mode: "insensitive" } } })) ||
      (await prisma.customer.create({ data: { name, phone, isGuest: true } }));

    const review = await prisma.review.create({
      data: {
        customerId: customer.id,
        rating,
        title,
        comment,
        isApproved: true,
      },
    });

    return NextResponse.json({ success: true, review });
  } catch (error: any) {
    return apiError(error, "Failed to submit review");
  }
}
