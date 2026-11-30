import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { customerId, reader } = body; // reader: 'ADMIN' | 'CUSTOMER'

    if (!customerId) {
      return NextResponse.json({ error: "customerId is required" }, { status: 400 });
    }

    // If reader is ADMIN, mark messages sent by CUSTOMER as read
    // If reader is CUSTOMER, mark messages sent by ADMIN as read
    const targetSenderType = reader === "ADMIN" ? "CUSTOMER" : "ADMIN";

    const updateResult = await prisma.chatMessage.updateMany({
      where: {
        customerId,
        senderType: targetSenderType,
        isRead: false,
      },
      data: {
        isRead: true,
      },
    });

    // If customer read messages, also mark chat notifications as read
    if (reader === "CUSTOMER") {
      await prisma.notification.updateMany({
        where: {
          customerId,
          type: "CHAT_MESSAGE",
          isRead: false,
        },
        data: {
          isRead: true,
        },
      });
    }

    return NextResponse.json({
      success: true,
      updatedCount: updateResult.count,
    });
  } catch (error: any) {
    console.error("POST /api/chat/read error:", error);
    return NextResponse.json({ error: "Failed to mark messages as read" }, { status: 500 });
  }
}
