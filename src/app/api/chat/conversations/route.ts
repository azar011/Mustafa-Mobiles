import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.toLowerCase().trim() || "";

    // Fetch all customers who have chat messages or recent bookings
    const customers = await prisma.customer.findMany({
      where: search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { phone: { contains: search } },
              { email: { contains: search, mode: "insensitive" } },
            ],
          }
        : undefined,
      include: {
        chatMessages: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        serviceBookings: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            id: true,
            bookingNumber: true,
            brand: true,
            model: true,
            status: true,
            pickupFeePaid: true,
            createdAt: true,
          },
        },
        _count: {
          select: {
            chatMessages: {
              where: {
                senderType: "CUSTOMER",
                isRead: false,
              },
            },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 50,
    });

    // Format list of conversations
    const conversations = customers
      .map((c) => {
        const lastMsg = c.chatMessages[0] || null;
        const unreadCount = c._count.chatMessages;
        const latestBooking = c.serviceBookings[0] || null;
        const sortTime = lastMsg
          ? new Date(lastMsg.createdAt).getTime()
          : latestBooking
          ? new Date(latestBooking.createdAt).getTime()
          : new Date(c.updatedAt).getTime();

        return {
          customer: {
            id: c.id,
            name: c.name,
            phone: c.phone,
            email: c.email,
          },
          lastMessage: lastMsg
            ? {
                id: lastMsg.id,
                message: lastMsg.message,
                senderType: lastMsg.senderType,
                senderName: lastMsg.senderName,
                createdAt: lastMsg.createdAt,
                isRead: lastMsg.isRead,
              }
            : null,
          unreadCount,
          latestBooking,
          sortTime,
        };
      })
      .sort((a, b) => b.sortTime - a.sortTime);

    return NextResponse.json({
      success: true,
      conversations,
      totalUnread: conversations.reduce((acc, c) => acc + c.unreadCount, 0),
    });
  } catch (error: any) {
    console.error("GET /api/chat/conversations error:", error);
    return NextResponse.json({ error: "Failed to load conversations" }, { status: 500 });
  }
}
