import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";

export async function GET() {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // "today" starts at midnight in India, whatever time zone the server runs in
    const IST = 5.5 * 60 * 60 * 1000;
    const todayStart = new Date(Math.floor((Date.now() + IST) / 86_400_000) * 86_400_000 - IST);

    // Parallel metric queries tailored for single master admin/technician
    const [
      totalSuccessfulPayments,
      todayPayments,
      newServiceRequests,
      awaitingInspection,
      repairsInProgress,
      readyForDelivery,
      pendingProductOrders,
      totalOrders,
      totalBookings,
      pendingPickups,
      quotationsAwaitingApproval,
      recentBookings,
      recentOrders,
      recentPayments,
    ] = await Promise.all([
      // 1. Total revenue
      prisma.payment.aggregate({
        where: { status: "SUCCESS" },
        _sum: { amount: true },
      }),
      // 2. Today's revenue
      prisma.payment.aggregate({
        where: {
          status: "SUCCESS",
          createdAt: { gte: todayStart },
        },
        _sum: { amount: true },
      }),
      // 3. New Service Requests
      prisma.serviceBooking.count({
        where: {
          status: { in: ["PAYMENT_COMPLETED", "PICKUP_REQUESTED"] },
        },
      }),
      // 4. Devices Awaiting Inspection
      prisma.serviceBooking.count({
        where: {
          status: { in: ["RECEIVED_AT_SHOP", "UNDER_INSPECTION"] },
        },
      }),
      // 5. Repairs In Progress
      prisma.serviceBooking.count({
        where: {
          status: { in: ["REPAIR_APPROVED", "REPAIR_IN_PROGRESS"] },
        },
      }),
      // 6. Ready for Delivery
      prisma.serviceBooking.count({
        where: {
          status: { in: ["REPAIR_COMPLETED", "READY_FOR_DELIVERY"] },
        },
      }),
      // 7. Pending Product Orders
      prisma.productOrder.count({
        where: {
          status: { in: ["PENDING_PAYMENT", "PAYMENT_COMPLETED", "PROCESSING", "ORDER_CONFIRMED"] },
        },
      }),
      // Total orders & bookings
      prisma.productOrder.count(),
      prisma.serviceBooking.count(),
      prisma.serviceBooking.count({
        where: { status: { in: ["PICKUP_REQUESTED", "PICKUP_ASSIGNED"] } },
      }),
      prisma.serviceBooking.count({
        where: { status: "AWAITING_CUSTOMER_APPROVAL" },
      }),
      // Recent bookings
      prisma.serviceBooking.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: { customer: true, serviceCategory: true },
      }),
      // Recent orders
      prisma.productOrder.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: { customer: true },
      }),
      // Recent payments
      prisma.payment.findMany({
        take: 6,
        where: { status: "SUCCESS" },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return NextResponse.json({
      metrics: {
        todayRevenue: todayPayments._sum.amount || 0,
        totalRevenue: totalSuccessfulPayments._sum.amount || 0,
        newServiceRequests,
        awaitingInspection,
        repairsInProgress,
        readyForDelivery,
        pendingProductOrders,
        pendingPickups,
        quotationsAwaitingApproval,
        totalOrders,
        totalBookings,
      },
      recentBookings,
      recentOrders,
      recentPayments,
    });
  } catch (error: any) {
    console.error("Admin overview error:", error);
    return NextResponse.json({ error: "Failed to load dashboard metrics" }, { status: 500 });
  }
}
