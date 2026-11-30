import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "mustafa-mobiles-jwt-secret-key-2026";

async function getCustomerId(req: Request): Promise<string | null> {
  const cookieHeader = req.headers.get("cookie") || "";
  const match = cookieHeader.match(/customer_token=([^;]+)/);
  if (!match) return null;

  try {
    const decoded: any = jwt.verify(match[1], JWT_SECRET);
    return decoded?.customerId || null;
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    let customerId = searchParams.get("customerId");
    const phone = searchParams.get("phone");

    if (!customerId) {
      customerId = await getCustomerId(req);
    }

    if (!customerId && phone) {
      const clean = phone.replace(/\D/g, "").slice(-10);
      const cust = await prisma.customer.findFirst({
        where: { phone: { contains: clean } },
      });
      if (cust) customerId = cust.id;
    }

    if (!customerId) {
      return NextResponse.json({ notifications: [], unreadCount: 0 });
    }

    const notifications = await prisma.notification.findMany({
      where: { customerId },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    const unreadCount = notifications.filter((n) => !n.isRead).length;

    return NextResponse.json({
      success: true,
      notifications,
      unreadCount,
    });
  } catch (error: any) {
    console.error("GET /api/notifications error:", error);
    return NextResponse.json({ error: "Failed to load notifications" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { id, customerId, markAllRead } = body;

    if (markAllRead && customerId) {
      await prisma.notification.updateMany({
        where: { customerId, isRead: false },
        data: { isRead: true },
      });
      return NextResponse.json({ success: true });
    }

    if (id) {
      await prisma.notification.update({
        where: { id },
        data: { isRead: true },
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid parameters" }, { status: 400 });
  } catch (error: any) {
    console.error("PATCH /api/notifications error:", error);
    return NextResponse.json({ error: "Failed to update notification" }, { status: 500 });
  }
}
