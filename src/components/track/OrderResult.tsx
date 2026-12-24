import { X } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { statusLabel } from "./constants";
import { PendingPaymentNotices } from "./PendingPaymentNotices";
import { OrderStatusNotices } from "./OrderStatusNotices";
import { OrderItemsSummary } from "./OrderItemsSummary";
import type { TrackedOrder } from "./types";

interface OrderResultProps {
  orderData: TrackedOrder;
  setCancelOrderUpi: (value: string) => void;
  setCancelOrderOpen: (open: boolean) => void;
}

export function OrderResult({
  orderData,
  setCancelOrderUpi,
  setCancelOrderOpen,
}: OrderResultProps) {
  const isCancellable = [
    "PENDING_PAYMENT",
    "PAYMENT_COMPLETED",
    "ORDER_CONFIRMED",
    "PROCESSING",
    "PACKED",
    "READY_FOR_PICKUP",
  ].includes(orderData.status);
  const paidPayment = (orderData.payments || []).find(
    (p) => p.status === "SUCCESS" || p.status === "REFUNDED"
  );
  const refundRecord =
    orderData.refunds?.[0] ||
    (orderData.payments || []).flatMap((p) => p.refunds || [])?.[0];

  return (
    <div className="step-in space-y-8">
      <PendingPaymentNotices payments={orderData.payments} />
      <div className="ruled">
        <h2
          role="status"
          className={`rise text-4xl sm:text-5xl font-extrabold leading-tight ${
            orderData.status === "PAYMENT_COMPLETED" || orderData.status === "REFUND_INITIATED"
              ? "text-amber-800"
              : orderData.status === "CANCELLED"
              ? "text-red-700"
              : orderData.status === "REFUNDED" || orderData.status === "DELIVERED" || orderData.status === "ORDER_CONFIRMED"
              ? "text-emerald-800"
              : "text-navy-900"
          }`}
        >
          {orderData.status === "PAYMENT_COMPLETED"
            ? "Awaiting admin call"
            : orderData.status === "REFUND_INITIATED"
            ? "Refund in progress"
            : statusLabel(orderData.status)}
        </h2>
        <p className="mt-2 text-slate-600">
          Order <span className="font-semibold text-navy-900 tabular">{orderData.orderNumber}</span>, placed on {formatDate(orderData.createdAt)}
        </p>
      </div>

      <OrderStatusNotices orderData={orderData} paidPayment={paidPayment} refundRecord={refundRecord} />

      <OrderItemsSummary orderData={orderData} />

      {isCancellable && (
        <button
          type="button"
          onClick={() => {
            const defaultUpi =
              paidPayment?.customerUpiId ||
      "";
            setCancelOrderUpi(defaultUpi);
            setCancelOrderOpen(true);
          }}
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-red-700 underline"
        >
          <X className="w-4 h-4" />
          Cancel order
        </button>
      )}
    </div>
  );
}
