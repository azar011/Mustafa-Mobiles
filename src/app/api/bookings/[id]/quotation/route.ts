import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin, isCustomerOwner } from "@/lib/auth";
import { createPaymentOrder } from "@/lib/payment";
import { PaymentType } from "@prisma/client";
import { BadInput, readBody, text, optText, num, oneOf, apiError } from "@/lib/validate";

// Admin creates or updates quotation for device repair
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params; // bookingId
    const body = await readBody(req);
    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 30) {
      throw new BadInput("A quotation needs between 1 and 30 items.");
    }
    const items = body.items.map((it: any) => ({
      itemType: oneOf(it?.itemType || "PART", ["PART", "LABOUR", "OTHER"] as const, "item type"),
      description: text(it?.description, "Item description", 200),
      quantity: num(it?.quantity ?? 1, "Quantity", { min: 1, max: 100, int: true }),
      unitPrice: num(it?.unitPrice, "Unit price", { max: 1_000_000 }),
    }));

    let totalParts = 0;
    let totalLabour = 0;

    for (const item of items) {
      const lineTotal = item.unitPrice * item.quantity;
      if (item.itemType === "PART") totalParts += lineTotal;
      else totalLabour += lineTotal;
    }

    const taxAmount = num(body.tax || 0, "Tax", { max: 1_000_000 });
    const totalAmount = totalParts + totalLabour + taxAmount;
    if (totalAmount <= 0) throw new BadInput("The quotation total must be more than zero.");

    const booking = await prisma.serviceBooking.findUnique({
      where: { id },
      include: { payments: { where: { paymentType: "REPAIR_QUOTATION", status: "SUCCESS" } } },
    });
    if (!booking) throw new BadInput("Booking not found.", 404);
    if (["CANCELLED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(booking.status)) {
      throw new BadInput("A quotation cannot be changed at this stage.", 409);
    }
    if (booking.payments.length) throw new BadInput("The customer has already paid this quotation.", 409);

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
    return apiError(error, "Failed to generate repair quotation");
  }
}

// Customer approves, rejects, or requests clarification
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params; // bookingId
    const body = await readBody(req);
    const { approved, phone } = body;
    const customerNotes = optText(body.customerNotes, "Notes", 500);

    const booking = await prisma.serviceBooking.findUnique({
      where: { id },
      include: { quotation: true, customer: true },
    });

    if (!booking || !booking.quotation) {
      return NextResponse.json({ error: "Booking or quotation not found" }, { status: 404 });
    }

    if (!(await isCustomerOwner(booking.customer, phone))) {
      return NextResponse.json({ error: "Please sign in or track this booking with your mobile number." }, { status: 401 });
    }

    if (typeof approved !== "boolean") throw new BadInput("Choose approve or decline.");
    // one decision only, and only while the shop is waiting for it
    if (booking.status !== "AWAITING_CUSTOMER_APPROVAL" || booking.quotation.isApproved !== null) {
      throw new BadInput("This quotation is no longer waiting for your decision.", 409);
    }

    if (approved) {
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
    return apiError(error, "Failed to process quotation decision");
  }
}
