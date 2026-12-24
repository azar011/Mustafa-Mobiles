import { formatINR } from "@/lib/utils";
import type { Refund } from "@prisma/client";
import type { PaymentWithRefunds, Serialized } from "@/components/api-types";
import type { TrackedOrder } from "./types";

interface OrderStatusNoticesProps {
  orderData: TrackedOrder;
  paidPayment: PaymentWithRefunds | undefined;
  refundRecord: Serialized<Refund> | undefined;
}

export function OrderStatusNotices({
  orderData,
  paidPayment,
  refundRecord,
}: OrderStatusNoticesProps) {
  return (
    <>
      {orderData.status === "PAYMENT_COMPLETED" && (
        <p className="text-lg text-navy-700 max-w-2xl">
          Your payment is verified. Admin will call <strong className="whitespace-nowrap">+91 {orderData.customer?.phone}</strong> to confirm delivery before placing your order.
        </p>
      )}

      {orderData.status === "ORDER_CONFIRMED" && (
        <p className="text-lg text-navy-700 max-w-2xl">
          Admin confirmed your order after call. Your items are being prepared for {orderData.deliveryType === "STORE_PICKUP" ? "in-store pickup" : "doorstep delivery"}.
        </p>
      )}

      {orderData.status === "REFUND_INITIATED" && (
        <div className="text-navy-700 space-y-1">
          <p className="text-lg">Order cancelled. Refund returning in 2-3 working days.</p>
          <p className="break-words">
            Amount: <strong>{formatINR(orderData.totalAmount)}</strong>, UPI:{" "}
            <strong>{refundRecord?.customerUpiId || paidPayment?.customerUpiId || "we will call to confirm it"}</strong>
          </p>
          {refundRecord?.reason && <p className="text-sm text-slate-600">Reason: {refundRecord.reason}</p>}
        </div>
      )}

      {orderData.status === "REFUNDED" && (
        <p className="text-lg text-navy-700 break-words">
          <strong>{formatINR(refundRecord?.amount || orderData.totalAmount)}</strong> returned to{" "}
          <strong>{refundRecord?.customerUpiId || "your account"}</strong>
          {refundRecord?.gatewayRefundId ? `. Ref: ${refundRecord.gatewayRefundId}` : ""}.
        </p>
      )}

      {orderData.status === "CANCELLED" && orderData.notes && (
        <p className="text-lg text-navy-700">{orderData.notes}</p>
      )}
    </>
  );
}
