import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "mustafa-mobiles-jwt-secret-key-2026";

async function getAuthContext(req: Request) {
  const cookieHeader = req.headers.get("cookie") || "";
  let adminUser: any = null;
  let customerUser: any = null;

  // Check admin token
  const adminMatch = cookieHeader.match(/admin_token=([^;]+)/);
  if (adminMatch) {
    try {
      const decoded: any = jwt.verify(adminMatch[1], JWT_SECRET);
      if (decoded?.id) {
        adminUser = await prisma.user.findUnique({
          where: { id: decoded.id },
          include: { adminProfile: true, staffProfile: true },
        });
      }
    } catch {}
  }

  // Check customer token
  const custMatch = cookieHeader.match(/customer_token=([^;]+)/);
  if (custMatch) {
    try {
      const decoded: any = jwt.verify(custMatch[1], JWT_SECRET);
      if (decoded?.customerId) {
        customerUser = await prisma.customer.findUnique({
          where: { id: decoded.customerId },
        });
      }
    } catch {}
  }

  return { adminUser, customerUser };
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const { adminUser, customerUser } = await getAuthContext(req);

    let customerId = searchParams.get("customerId");
    const phone = searchParams.get("phone");

    // If customer is querying for their own messages
    if (!customerId && customerUser) {
      customerId = customerUser.id;
    }

    // If query by phone
    if (!customerId && phone) {
      const cleanPhone = phone.replace(/\D/g, "");
      const found = await prisma.customer.findFirst({
        where: { phone: { contains: cleanPhone.slice(-10) } },
      });
      if (found) customerId = found.id;
    }

    if (!customerId) {
      return NextResponse.json({ messages: [], unreadCount: 0 });
    }

    const messages = await prisma.chatMessage.findMany({
      where: { customerId },
      orderBy: { createdAt: "asc" },
      include: {
        booking: {
          select: {
            id: true,
            bookingNumber: true,
            brand: true,
            model: true,
            status: true,
          },
        },
      },
    });

    const isCustomerView = !adminUser;
    const unreadCount = messages.filter((m) =>
      isCustomerView ? m.senderType === "ADMIN" && !m.isRead : m.senderType === "CUSTOMER" && !m.isRead
    ).length;

    return NextResponse.json({
      success: true,
      messages,
      unreadCount,
    });
  } catch (error: any) {
    console.error("GET /api/chat/messages error:", error);
    return NextResponse.json({ error: "Failed to load chat messages" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { adminUser, customerUser } = await getAuthContext(req);

    let { customerId, phone, message, senderType, senderName, bookingId } = body;

    if (!message || !message.trim()) {
      return NextResponse.json({ error: "Message cannot be empty." }, { status: 400 });
    }

    const trimmedMsg = message.trim();

    // Determine sender type if not explicitly set
    if (!senderType) {
      senderType = adminUser ? "ADMIN" : "CUSTOMER";
    }

    // Resolve target customer
    let targetCustomer: any = null;
    if (customerId) {
      targetCustomer = await prisma.customer.findUnique({ where: { id: customerId } });
    } else if (customerUser) {
      targetCustomer = customerUser;
      customerId = customerUser.id;
    } else if (phone) {
      const cleanDigits = phone.replace(/\D/g, "").slice(-10);
      targetCustomer = await prisma.customer.findFirst({
        where: { phone: { contains: cleanDigits } },
      });
      if (!targetCustomer && senderType === "CUSTOMER") {
        // Create customer record if needed
        targetCustomer = await prisma.customer.create({
          data: {
            name: senderName || `Customer (${cleanDigits})`,
            phone: cleanDigits,
            isGuest: true,
          },
        });
      }
      if (targetCustomer) {
        customerId = targetCustomer.id;
      }
    }

    if (!targetCustomer || !customerId) {
      return NextResponse.json({ error: "Customer not found." }, { status: 400 });
    }

    // Determine sender name
    const finalSenderName =
      senderType === "ADMIN"
        ? adminUser?.name || senderName || "Mustafa (Admin Support)"
        : targetCustomer.name || senderName || "Customer";

    // Create Chat Message
    const chatMsg = await prisma.chatMessage.create({
      data: {
        customerId,
        senderType,
        senderName: finalSenderName,
        adminId: senderType === "ADMIN" ? adminUser?.id || null : null,
        message: trimmedMsg,
        bookingId: bookingId || null,
        isRead: false,
      },
    });

    // If sent by Admin, create Customer In-App Notification
    if (senderType === "ADMIN") {
      await prisma.notification.create({
        data: {
          customerId: targetCustomer.id,
          type: "CHAT_MESSAGE",
          title: "New Message from Mustafa Mobiles",
          message: trimmedMsg.length > 90 ? `${trimmedMsg.slice(0, 87)}...` : trimmedMsg,
          channel: "IN_APP",
          isRead: false,
          payload: {
            chatMessageId: chatMsg.id,
            bookingId: bookingId || null,
          },
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: chatMsg,
    });
  } catch (error: any) {
    console.error("POST /api/chat/messages error:", error);
    return NextResponse.json({ error: "Failed to send chat message" }, { status: 500 });
  }
}
