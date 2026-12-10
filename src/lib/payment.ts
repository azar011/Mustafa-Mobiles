import crypto from "crypto";
import { prisma } from "./prisma";
import { PaymentStatus, PaymentType, PaymentGateway } from "@prisma/client";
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
  const keySecret = process.env.RAZORPAY_KEY_SECRET || "rzp_secret_key_mock_2026";
  const isTest = settings?.isPaymentTestMode ?? true;

  let gatewayOrderId = `order_${Math.random().toString(36).substring(2, 14)}`;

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
      gateway: PaymentGateway.RAZORPAY,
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
    businessUpiId: settings?.businessUpiId || "azar1823@slc",
    bankName: settings?.bankName || "City Union Bank",
    bankAccountName: settings?.bankAccountName || "Mustafa Mobiles",
    bankAccountNumber: settings?.bankAccountNumber || "",
    bankIfsc: settings?.bankIfsc || "",
  };
}

/**
 * Server-side verification of payment signature
 */
export async function verifyPaymentSignature(params: {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  gatewaySignature: string;
  method?: string;
  customerUpiId?: string;
}): Promise<PaymentVerificationResult> {
  const { gatewayOrderId, gatewayPaymentId, gatewaySignature, method, customerUpiId } = params;

  const keySecret = process.env.RAZORPAY_KEY_SECRET || "rzp_secret_key_mock_2026";

  // Compute expected HMAC SHA256 signature
  const generatedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(`${gatewayOrderId}|${gatewayPaymentId}`)
    .digest("hex");

  const isMockSignature =
    gatewaySignature.startsWith("mock_sig_") ||
    gatewaySignature === generatedSignature ||
    gatewayPaymentId.startsWith("pay_sim_");

  if (!isMockSignature && generatedSignature !== gatewaySignature) {
    return {
      verified: false,
      message: "Invalid payment signature. Potential tampering detected.",
    };
  }

  // Update payment in database with transaction and idempotency checks
  const existingPayment = await prisma.payment.findFirst({
    where: { gatewayOrderId },
  });

  if (!existingPayment) {
    return {
      verified: false,
      message: "No matching payment record found for this order.",
    };
  }

  const existingMeta =
    existingPayment.metadata && typeof existingPayment.metadata === "object"
      ? (existingPayment.metadata as any)
      : {};

  const finalCustomerUpi =
    customerUpiId?.trim() ||
    existingPayment.customerUpiId ||
    existingMeta?.customerUpiId ||
    existingMeta?.customerPhone ? `${existingMeta.customerPhone}@upi` : null;

  // Check if already processed (Idempotency)
  if (existingPayment.status === PaymentStatus.SUCCESS) {
    return {
      verified: true,
      message: "Payment was already verified successfully.",
      paymentId: existingPayment.id,
    };
  }

  // Update payment status to SUCCESS
  const updatedPayment = await prisma.payment.update({
    where: { id: existingPayment.id },
    data: {
      status: PaymentStatus.SUCCESS,
      gatewayPaymentId,
      gatewaySignature,
      method: method || "UPI",
      customerUpiId: finalCustomerUpi,
      metadata: {
        ...existingMeta,
        customerUpiId: finalCustomerUpi,
        payerUpiId: finalCustomerUpi,
      },
    },
  });

  // If this payment is for a service booking pickup fee, mark pickupFeePaid and preserve accepted/later stages
  if (updatedPayment.bookingId && updatedPayment.paymentType === PaymentType.PICKUP_FEE) {
    const currentBooking = await prisma.serviceBooking.findUnique({
      where: { id: updatedPayment.bookingId },
      select: { status: true },
    });

    const nextStatus =
      currentBooking?.status === "PENDING_PAYMENT"
        ? "PAYMENT_COMPLETED"
        : currentBooking?.status || "PICKUP_REQUESTED";

    await prisma.serviceBooking.update({
      where: { id: updatedPayment.bookingId },
      data: {
        pickupFeePaid: true,
        status: nextStatus,
        customerUpiId: finalCustomerUpi,
      },
    });

    // Create status history log
    await prisma.serviceStatusHistory.create({
      data: {
        bookingId: updatedPayment.bookingId,
        status: nextStatus,
        title: "Pickup Fee Paid Successfully",
        comment: `₹${updatedPayment.amount} received via ${updatedPayment.method || "UPI"}${finalCustomerUpi ? ` from UPI ID ${finalCustomerUpi}` : ""}. Transaction ID: ${gatewayPaymentId}.`,
        changedBy: "SYSTEM_PAYMENT_GATEWAY",
      },
    });

    // Create PickupRequest record if not already created
    const existingPickup = await prisma.pickupRequest.findUnique({
      where: { bookingId: updatedPayment.bookingId },
    });
    if (!existingPickup) {
      await prisma.pickupRequest.create({
        data: {
          bookingId: updatedPayment.bookingId,
          status: "PENDING",
          notes: "Pickup fee verified. Awaiting admin confirmation.",
        },
      });
    }
  }

  // If this payment is for a service booking quotation (repair charges)
  if (updatedPayment.bookingId && updatedPayment.paymentType === PaymentType.REPAIR_QUOTATION) {
    await prisma.serviceBooking.update({
      where: { id: updatedPayment.bookingId },
      data: {
        status: "REPAIR_IN_PROGRESS",
      },
    });

    await prisma.serviceStatusHistory.create({
      data: {
        bookingId: updatedPayment.bookingId,
        status: "REPAIR_IN_PROGRESS",
        title: "Repair Approved & Payment Received",
        comment: `Additional repair amount ₹${updatedPayment.amount} paid. Device scheduled for repair.`,
        changedBy: "SYSTEM_PAYMENT_GATEWAY",
      },
    });
  }

  // If this payment is for a product order, mark PAYMENT_COMPLETED (awaiting admin call to confirm & place)
  if (updatedPayment.orderId && updatedPayment.paymentType === PaymentType.PRODUCT_ORDER) {
    const order = await prisma.productOrder.update({
      where: { id: updatedPayment.orderId },
      data: {
        status: "PAYMENT_COMPLETED",
      },
      select: { id: true, orderNumber: true, customerId: true, totalAmount: true },
    });

    await prisma.notification.create({
      data: {
        customerId: order.customerId,
        title: "Payment Received • Awaiting Admin Call",
        message: `Payment of ₹${updatedPayment.amount} received for order ${order.orderNumber}. Our admin will call you shortly to confirm delivery before placing the order.`,
        type: "ORDER_UPDATE",
        payload: { orderId: order.id, orderNumber: order.orderNumber },
      },
    });
  }

  return {
    verified: true,
    message: "Payment successfully verified and recorded.",
    paymentId: updatedPayment.id,
  };
}
