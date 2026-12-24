import { NextResponse } from "next/server";
import { getAuthenticatedCustomer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const customerSession = await getAuthenticatedCustomer();
  if (!customerSession) {
    return NextResponse.json({ customer: null });
  }

  const customer = await prisma.customer.findUnique({
    where: { id: customerSession.customerId },
    include: {
      // store pickup orders record the shop counter as their address; it is not the customer's
      addresses: { where: { doorNo: { not: "Shop Pickup Counter" } } },
      serviceBookings: {
        orderBy: { createdAt: "desc" },
        take: 200,
        include: {
          serviceCategory: true,
          quotation: true,
          payments: { include: { refunds: true } },
          statusHistory: { orderBy: { createdAt: "desc" }, take: 5 },
        },
      },
      productOrders: {
        orderBy: { createdAt: "desc" },
        take: 200,
        include: {
          items: true,
          payments: { include: { refunds: true }, orderBy: { createdAt: "desc" } },
          refunds: { orderBy: { createdAt: "desc" } },
        },
      },
    },
  });

  return NextResponse.json({ customer });
}
