import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedCustomer } from "@/lib/auth";
import { readBody, apiError } from "@/lib/validate";

export async function GET() {
  try {
    const session = await getAuthenticatedCustomer();
    if (!session) {
      return NextResponse.json({ notifications: [], unreadCount: 0 });
    }
    const customerId = session.customerId;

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
    const session = await getAuthenticatedCustomer();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id, markAllRead } = await readBody(req);
    if (!markAllRead && typeof id !== "string") {
      return NextResponse.json({ error: "Invalid parameters" }, { status: 400 });
    }

    // customerId in the filter means nobody can touch another customer's rows
    await prisma.notification.updateMany({
      where: { customerId: session.customerId, ...(markAllRead ? { isRead: false } : { id }) },
      data: { isRead: true },
    });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return apiError(error, "Failed to update notification");
  }
}
