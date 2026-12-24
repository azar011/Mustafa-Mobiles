import crypto from "crypto";
import { prisma } from "./prisma";
import { PaymentStatus, PaymentType, PaymentGateway, Prisma, Payment } from "@prisma/client";
import { generatePaymentNumber } from "./utils";

export interface CreateOrderParams {
  amount: number;
  currency?: string;
  receipt: string;
  notes?: Record<string, string>;
  paymentType: PaymentType;
  bookingId?: string;
  orderId?: string;
  customerUpiId?: string;
}

export interface PaymentVerificationResult {
  verified: boolean;
  message: string;
  paymentId?: string;
}

/**
 * Creates a payment order for Razorpay or test environment
 */
export async function createPaymentOrder(params: CreateOrderParams) {
  const { amount, receipt, notes, paymentType, bookingId, orderId } = params;
  const paymentNumber = generatePaymentNumber();

  // Settings lookup to check test mode or keys
  const settings = await prisma.businessSettings.findFirst({
    where: { id: "default" },
  });
  const keyId = settings?.razorpayKeyId || process.env.RAZORPAY_KEY_ID || "rzp_test_mustafamobile";
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const isTest = settings?.isPaymentTestMode ?? true;

  let gatewayOrderId = `order_${crypto.randomBytes(12).toString("hex")}`;

  // If live keys exist and not test mode, create order on Razorpay
  if (!isTest && keyId && keySecret && !keyId.includes("test_mustafa")) {
    try {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
      const res = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${auth}`,
        },
        body: JSON.stringify({
          amount: Math.round(amount * 100), // amount in paise
          currency: "INR",
          receipt,
          notes: notes || {},
        }),
      });
      if (res.ok) {
        const data = await res.json();
        gatewayOrderId = data.id;
      }
    } catch (e) {
      console.warn("Razorpay API call failed, generating simulated order:", e);
    }
  }

  // Record initial pending payment in Database
  const payment = await prisma.payment.create({
    data: {
      paymentNumber,
      paymentType,
      amount,
      currency: "INR",
      gateway: PaymentGateway.UPI_DIRECT,
      gatewayOrderId,
      status: PaymentStatus.PENDING,
      customerUpiId: params.customerUpiId || notes?.customerUpiId || null,
      bookingId: bookingId || null,
      orderId: orderId || null,
      metadata: notes ? (notes as any) : undefined,
    },
  });

  return {
    paymentId: payment.id,
    paymentNumber: payment.paymentNumber,
    gatewayOrderId,
    amount,
    currency: "INR",
    keyId,
    isTest,
    businessUpiId: settings?.businessUpiId || "",
    bankName: settings?.bankName || "",
    bankAccountName: settings?.bankAccountName || "Mustafa Mobiles",
    bankAccountNumber: settings?.bankAccountNumber || "",
    bankIfsc: settings?.bankIfsc || "",
  };
}

/**
 * Marks a PENDING payment as paid and moves the booking / order forward, all in one transaction.
 * Returns false when the payment was already processed, so calling it twice is harmless.
 */
export async function markPaymentSuccess(
  paymentId: string,
  data: Prisma.PaymentUncheckedUpdateManyInput
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const claimed = await tx.payment.updateMany({
      where: { id: paymentId, status: PaymentStatus.PENDING },
      data: { ...data, status: PaymentStatus.SUCCESS },
    });
    if (claimed.count === 0) return false;

    const payment = await tx.payment.findUniqueOrThrow({ where: { id: paymentId } });
    await applyPaymentEffects(tx, payment);
    return true;
  });
}

async function applyPaymentEffects(tx: Prisma.TransactionClient, payment: Payment) {
  const reference = payment.gatewayPaymentId;

  if (payment.bookingId) {
    const booking = await tx.serviceBooking.findUniqueOrThrow({ where: { id: payment.bookingId } });
    const isPickupFee = payment.paymentType === PaymentType.PICKUP_FEE;
    // A cancelled booking stays cancelled; the admin refunds it from the bookings screen
    const status =
      booking.status === "CANCELLED"
        ? booking.status
        : isPickupFee
          ? booking.status === "PENDING_PAYMENT" ? "PAYMENT_COMPLETED" : booking.status
          : "REPAIR_IN_PROGRESS";

    await tx.serviceBooking.update({
      where: { id: booking.id },
      data: { status, ...(isPickupFee ? { pickupFeePaid: true } : {}) },
    });
    await tx.serviceStatusHistory.create({
      data: {
        bookingId: booking.id,
        status,
        title: isPickupFee ? "Pickup Fee Paid" : "Repair Payment Received",
        comment: `₹${payment.amount} received. Reference: ${reference}.`,
        changedBy: "PAYMENT",
      },
    });
    if (isPickupFee) {
      await tx.pickupRequest.upsert({
        where: { bookingId: booking.id },
        update: {},
        create: { bookingId: booking.id, status: "PENDING", notes: "Pickup fee verified." },
      });
    }
  }

  if (payment.orderId) {
    const order = await tx.productOrder.findUniqueOrThrow({ where: { id: payment.orderId } });
    // Money that arrives for a cancelled order has to go back
    const wasCancelled = order.status === "CANCELLED";
    if (order.couponId && !wasCancelled) {
      await tx.coupon.update({ where: { id: order.couponId }, data: { usedCount: { increment: 1 } } });
    }
    await tx.productOrder.update({
      where: { id: order.id },
      data: {
        status: wasCancelled
          ? "REFUND_INITIATED"
          : order.status === "PENDING_PAYMENT" ? "PAYMENT_COMPLETED" : order.status,
      },
    });
    if (wasCancelled) {
      await tx.refund.create({
        data: {
          paymentId: payment.id,
          orderId: order.id,
          amount: payment.amount,
          reason: "Payment received for a cancelled order",
          status: "PENDING",
        },
      });
    }
    await tx.notification.create({
      data: {
        customerId: order.customerId,
        title: wasCancelled ? "Payment Received • Refund Due" : "Payment Received • Awaiting Admin Call",
        message: wasCancelled
          ? `₹${payment.amount} received for cancelled order ${order.orderNumber}. It will be refunded.`
          : `Payment of ₹${payment.amount} received for order ${order.orderNumber}. Our admin will call you to confirm delivery.`,
        type: "ORDER_UPDATE",
        payload: { orderId: order.id, orderNumber: order.orderNumber },
      },
    });
  }
}

/**
 * Server-side verification of a payment gateway signature
 */
export async function verifyPaymentSignature(params: {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  gatewaySignature: string;
  method?: string;
}): Promise<PaymentVerificationResult> {
  const { gatewayOrderId, gatewayPaymentId, gatewaySignature, method } = params;

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return { verified: false, message: "Online payment is not configured yet." };
  }

  const expected = Buffer.from(
    crypto.createHmac("sha256", keySecret).update(`${gatewayOrderId}|${gatewayPaymentId}`).digest("hex")
  );
  const received = Buffer.from(String(gatewaySignature));
  if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) {
    return { verified: false, message: "Invalid payment signature. Potential tampering detected." };
  }

  const payment = await prisma.payment.findFirst({ where: { gatewayOrderId } });
  if (!payment) {
    return { verified: false, message: "No matching payment record found for this order." };
  }

  const changed = await markPaymentSuccess(payment.id, {
    gatewayPaymentId,
    gatewaySignature,
    method: method || "UPI",
  });

  return {
    verified: true,
    message: changed ? "Payment successfully verified and recorded." : "Payment was already processed.",
    paymentId: payment.id,
  };
}
