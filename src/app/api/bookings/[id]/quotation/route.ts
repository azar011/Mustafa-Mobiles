import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { createPaymentOrder } from "@/lib/payment";
import { PaymentType } from "@prisma/client";

// Admin creates or updates quotation for device repair
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthenticatedAdmin(true);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params; // bookingId
    const body = await req.json();
    const { items, tax } = body;

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "At least one item is required in the quotation." }, { status: 400 });
    }

    let totalParts = 0;
    let totalLabour = 0;

    for (const item of items) {
      const lineTotal = Number(item.unitPrice || 0) * Number(item.quantity || 1);
      if (item.itemType === "PART") totalParts += lineTotal;
      else totalLabour += lineTotal;
    }

    const taxAmount = Number(tax || 0);
    const totalAmount = totalParts + totalLabour + taxAmount;

    // Transaction to update quotation and booking status
    const quotation = await prisma.$transaction(async (tx) => {
      // Delete old items if updating
      const existingQuotation = await tx.repairQuotation.findUnique({
        where: { bookingId: id },
      });

      if (existingQuotation) {
        await tx.repairQuotationItem.deleteMany({
          where: { quotationId: existingQuotation.id },
        });

        const updatedQ = await tx.repairQuotation.update({
          where: { id: existingQuotation.id },
          data: {
            totalParts,
            totalLabour,
            tax: taxAmount,
            totalAmount,
            isApproved: null, // Reset approval state
            items: {
              create: items.map((it: any) => ({
                itemType: it.itemType || "PART",
                description: it.description,
                quantity: Number(it.quantity || 1),
                unitPrice: Number(it.unitPrice),
                total: Number(it.unitPrice) * Number(it.quantity || 1),
              })),
            },
          },
          include: { items: true },
        });

        await tx.serviceBooking.update({
          where: { id },
          data: { status: "AWAITING_CUSTOMER_APPROVAL" },
        });

        await tx.serviceStatusHistory.create({
          data: {
            bookingId: id,
            status: "AWAITING_CUSTOMER_APPROVAL",
            title: "Repair Quotation Prepared",
            comment: `Total estimate: ₹${totalAmount} (Parts: ₹${totalParts}, Labour: ₹${totalLabour}, Tax: ₹${taxAmount}). Sent to customer for approval.`,
            changedBy: admin.name,
          },
        });

        return updatedQ;
      } else {
        const createdQ = await tx.repairQuotation.create({
          data: {
            bookingId: id,
            totalParts,
            totalLabour,
            tax: taxAmount,
            totalAmount,
            isApproved: null,
            items: {
              create: items.map((it: any) => ({
                itemType: it.itemType || "PART",
                description: it.description,
                quantity: Number(it.quantity || 1),
                unitPrice: Number(it.unitPrice),
                total: Number(it.unitPrice) * Number(it.quantity || 1),
              })),
            },
          },
          include: { items: true },
        });

        await tx.serviceBooking.update({
          where: { id },
          data: { status: "AWAITING_CUSTOMER_APPROVAL" },
        });

        await tx.serviceStatusHistory.create({
          data: {
            bookingId: id,
            status: "AWAITING_CUSTOMER_APPROVAL",
            title: "Repair Quotation Prepared",
            comment: `Total estimate: ₹${totalAmount} (Parts: ₹${totalParts}, Labour: ₹${totalLabour}, Tax: ₹${taxAmount}). Awaiting customer approval.`,
            changedBy: admin.name,
          },
        });

        return createdQ;
      }
    });

    return NextResponse.json({ success: true, quotation });
  } catch (error: any) {
    console.error("Create quotation error:", error);
    return NextResponse.json({ error: "Failed to generate repair quotation" }, { status: 500 });
  }
}

// Customer approves, rejects, or requests clarification
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params; // bookingId
    const { approved, customerNotes } = await req.json();

    const booking = await prisma.serviceBooking.findUnique({
      where: { id },
      include: { quotation: true, customer: true },
    });

    if (!booking || !booking.quotation) {
      return NextResponse.json({ error: "Booking or quotation not found" }, { status: 404 });
    }

    if (approved === true) {
      await prisma.repairQuotation.update({
        where: { id: booking.quotation.id },
        data: {
          isApproved: true,
          approvedAt: new Date(),
          customerDecisionNotes: customerNotes || "Approved by customer",
        },
      });

      await prisma.serviceBooking.update({
        where: { id },
        data: { status: "REPAIR_APPROVED" },
      });

      await prisma.serviceStatusHistory.create({
        data: {
          bookingId: id,
          status: "REPAIR_APPROVED",
          title: "Repair Quotation Approved by Customer",
          comment: `Customer agreed to estimate of ₹${booking.quotation.totalAmount}. Ready for online payment or repair commencement.`,
          changedBy: booking.customer.name,
        },
      });

      // Generate payment order for the approved quotation
      const paymentOrder = await createPaymentOrder({
        amount: booking.quotation.totalAmount,
        receipt: `${booking.bookingNumber}-REPAIR`,
        paymentType: PaymentType.REPAIR_QUOTATION,
        bookingId: booking.id,
        notes: {
          bookingNumber: booking.bookingNumber,
          customerName: booking.customer.name,
          quotationId: booking.quotation.id,
        },
      });

      return NextResponse.json({
        success: true,
        status: "REPAIR_APPROVED",
        paymentOrder,
      });
    } else {
      // Customer rejected repair
      await prisma.repairQuotation.update({
        where: { id: booking.quotation.id },
        data: {
          isApproved: false,
          rejectedAt: new Date(),
          customerDecisionNotes: customerNotes || "Customer declined repair quotation.",
        },
      });

      await prisma.serviceBooking.update({
        where: { id },
        data: { status: "READY_FOR_DELIVERY" },
      });

      await prisma.serviceStatusHistory.create({
        data: {
          bookingId: id,
          status: "READY_FOR_DELIVERY",
          title: "Repair Declined by Customer",
          comment: `Customer declined quotation. Device marked for return delivery as per shop policy. Notes: ${customerNotes || "None"}`,
          changedBy: booking.customer.name,
        },
      });

      return NextResponse.json({
        success: true,
        status: "DECLINED",
        message: "Your decision has been recorded. Our team will arrange return delivery of your device.",
      });
    }
  } catch (error: any) {
    console.error("Customer quotation decision error:", error);
    return NextResponse.json({ error: "Failed to process quotation decision" }, { status: 500 });
  }
}
