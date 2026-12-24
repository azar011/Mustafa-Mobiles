import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const orderNumber = searchParams.get("orderNumber")?.trim();
    const phone = searchParams.get("phone")?.trim().replace(/\D/g, "").slice(-10);

    if (!orderNumber || !phone || phone.length !== 10) {
      return NextResponse.json(
        { error: "Both Order Number and 10-digit Mobile Number are required." },
        { status: 400 }
      );
    }

    const order = await prisma.productOrder.findFirst({
      where: {
        orderNumber: { equals: orderNumber, mode: "insensitive" },
        customer: { phone: { endsWith: phone } },
      },
      include: {
        customer: true,
        address: true,
        items: { include: { product: true } },
        delivery: { include: { staff: true } },
        payments: {
          include: { refunds: true },
          orderBy: { createdAt: "desc" },
        },
        refunds: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: "No matching order found. Please check your order reference and mobile number." },
        { status: 404 }
      );
    }

    return NextResponse.json({ order });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to track order" }, { status: 500 });
  }
}
