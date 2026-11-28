import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin(true);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const reportType = searchParams.get("type") || "sales"; // sales, repairs, inventory, customers

    if (reportType === "repairs") {
      const repairs = await prisma.serviceBooking.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          customer: true,
          serviceCategory: true,
          technician: true,
          quotation: true,
          payments: true,
        },
      });
      return NextResponse.json({ reportType: "repairs", data: repairs });
    }

    if (reportType === "inventory") {
      const products = await prisma.product.findMany({
        orderBy: { stock: "asc" },
        include: { category: true },
      });
      return NextResponse.json({ reportType: "inventory", data: products });
    }

    if (reportType === "customers") {
      const customers = await prisma.customer.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          _count: {
            select: { serviceBookings: true, productOrders: true },
          },
        },
      });
      return NextResponse.json({ reportType: "customers", data: customers });
    }

    // Default: Sales and Orders
    const orders = await prisma.productOrder.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        customer: true,
        items: true,
        payments: true,
      },
    });

    return NextResponse.json({ reportType: "sales", data: orders });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to generate reports" }, { status: 500 });
  }
}
