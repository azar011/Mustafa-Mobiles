import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";

// GET: Summary of operational data vs preserved customer accounts
export async function GET() {
  try {
    const admin = await getAuthenticatedAdmin(true);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [
      serviceBookingsCount,
      productOrdersCount,
      paymentsCount,
      refundsCount,
      deliveriesCount,
      quotationsCount,
      chatMessagesCount,
      notificationsCount,
      reviewsCount,
      customerAccountsCount,
      userAccountsCount,
      savedAddressesCount,
      productsCount,
    ] = await prisma.$transaction([
      prisma.serviceBooking.count(),
      prisma.productOrder.count(),
      prisma.payment.count(),
      prisma.refund.count(),
      prisma.delivery.count(),
      prisma.repairQuotation.count(),
      prisma.chatMessage.count(),
      prisma.notification.count(),
      prisma.review.count(),
      // Preserved data
      prisma.customer.count(),
      prisma.user.count(),
      prisma.address.count(),
      prisma.product.count(),
    ]);

    return NextResponse.json({
      operationalData: {
        serviceBookings: serviceBookingsCount,
        productOrders: productOrdersCount,
        payments: paymentsCount,
        refunds: refundsCount,
        deliveries: deliveriesCount,
        quotations: quotationsCount,
        chatMessages: chatMessagesCount,
        notifications: notificationsCount,
        reviews: reviewsCount,
        totalOperationalRecords:
          serviceBookingsCount +
          productOrdersCount +
          paymentsCount +
          refundsCount +
          deliveriesCount +
          quotationsCount +
          chatMessagesCount +
          notificationsCount +
          reviewsCount,
      },
      preservedData: {
        customers: customerAccountsCount,
        users: userAccountsCount,
        addresses: savedAddressesCount,
        products: productsCount,
      },
    });
  } catch (error: any) {
    console.error("Error fetching reset data summary:", error);
    return NextResponse.json(
      { error: "Failed to fetch summary data", details: error.message },
      { status: 500 }
    );
  }
}

// POST: Execute the reset of operational data (order/service to delivery)
// Customer accounts, users, addresses, products, settings are STRICTLY PRESERVED
export async function POST(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin(true);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const confirmation = (body.confirmation || "").toString().trim().toUpperCase();

    if (confirmation !== "RESET" && confirmation !== "CONFIRM_RESET_ALL_OPERATIONAL_DATA") {
      return NextResponse.json(
        {
          error:
            "Confirmation code invalid. Please type 'RESET' to confirm wiping operational service orders, bookings, and delivery records.",
        },
        { status: 400 }
      );
    }

    // Execute atomic cleanup in reverse dependency order
    const [
      refunds,
      payments,
      quotationItems,
      quotations,
      pickups,
      deliveries,
      statusHistories,
      bookingImages,
      orderItems,
      chatMessages,
      notifications,
      reviews,
      serviceBookings,
      productOrders,
    ] = await prisma.$transaction([
      prisma.refund.deleteMany({}),
      prisma.payment.deleteMany({}),
      prisma.repairQuotationItem.deleteMany({}),
      prisma.repairQuotation.deleteMany({}),
      prisma.pickupRequest.deleteMany({}),
      prisma.delivery.deleteMany({}),
      prisma.serviceStatusHistory.deleteMany({}),
      prisma.serviceBookingImage.deleteMany({}),
      prisma.orderItem.deleteMany({}),
      prisma.chatMessage.deleteMany({}),
      prisma.notification.deleteMany({}),
      prisma.review.deleteMany({}),
      prisma.serviceBooking.deleteMany({}),
      prisma.productOrder.deleteMany({}),
    ]);

    // Audit log the reset action
    try {
      await prisma.auditLog.create({
        data: {
          userId: admin.userId,
          action: "RESET_OPERATIONAL_DATA",
          entityType: "SYSTEM",
          details: {
            adminName: admin.name,
            adminEmail: admin.email,
            clearedServiceBookings: serviceBookings.count,
            clearedProductOrders: productOrders.count,
            clearedPayments: payments.count,
            clearedRefunds: refunds.count,
            clearedDeliveries: deliveries.count,
            clearedChatMessages: chatMessages.count,
            clearedNotifications: notifications.count,
            userAccountsPreserved: true,
            timestamp: new Date().toISOString(),
          },
        },
      });
    } catch (auditErr) {
      console.warn("Failed to create audit log entry for reset:", auditErr);
    }

    return NextResponse.json({
      success: true,
      message:
        "All operational service orders, bookings, quotations, deliveries, chat history, and payment records have been cleared. Customer accounts, addresses, and catalog have been preserved.",
      deletedCounts: {
        serviceBookings: serviceBookings.count,
        productOrders: productOrders.count,
        payments: payments.count,
        refunds: refunds.count,
        deliveries: deliveries.count,
        chatMessages: chatMessages.count,
        notifications: notifications.count,
        reviews: reviews.count,
      },
    });
  } catch (error: any) {
    console.error("Error clearing operational data:", error);
    return NextResponse.json(
      {
        error: "Failed to reset operational data",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
