import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { OrderStatus } from "@prisma/client";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const order = await prisma.productOrder.findFirst({
      where: {
        OR: [{ id }, { orderNumber: id }],
      },
      include: {
        customer: true,
        address: true,
        items: { include: { product: true } },
        delivery: { include: { staff: true } },
        payments: { orderBy: { createdAt: "desc" } },
        coupon: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({ order });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch order" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthenticatedAdmin(true);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { status, deliveryStaffId, notes } = await req.json();

    const order = await prisma.productOrder.findUnique({
      where: { id },
      include: { delivery: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const updated = await prisma.productOrder.update({
      where: { id },
      data: {
        status: status ? (status as OrderStatus) : undefined,
        notes: notes !== undefined ? notes : undefined,
      },
      include: { items: true },
    });

    // If order confirmed, deduct inventory if not already deducted
    if (status === "ORDER_CONFIRMED" && order.status !== "ORDER_CONFIRMED") {
      for (const item of updated.items) {
        await prisma.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });

        await prisma.inventory.create({
          data: {
            productId: item.productId,
            changeType: "SALE",
            quantityChange: -item.quantity,
            previousStock: 0,
            newStock: 0,
            notes: `Sold in Order ${order.orderNumber}`,
          },
        });
      }
    }

    // Delivery assignment
    if (deliveryStaffId) {
      if (order.delivery) {
        await prisma.delivery.update({
          where: { id: order.delivery.id },
          data: {
            staffId: deliveryStaffId,
            status: "ASSIGNED",
          },
        });
      } else {
        await prisma.delivery.create({
          data: {
            orderId: order.id,
            staffId: deliveryStaffId,
            deliveryType: "DELIVERY",
            status: "ASSIGNED",
          },
        });
      }
    }

    return NextResponse.json({ success: true, order: updated });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}
