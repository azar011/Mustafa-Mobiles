import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { formatINR, formatDate } from "@/lib/utils";
import { buildWhatsAppSupportUrl } from "@/lib/whatsapp";
import { statusLabel } from "@/components/track/constants";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import type { AccountCustomer, OrderSummary } from "./types";

interface OrdersTabProps {
  customer: AccountCustomer;
  productOrders: OrderSummary[];
  whatsappNumber: string;
  openCancelOrderModal: (order: OrderSummary) => void;
}

export function OrdersTab({
  customer,
  productOrders,
  whatsappNumber,
  openCancelOrderModal,
}: OrdersTabProps) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="section-title">Your orders</h2>
        <Link href="/shop" className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary-700 underline">
          Shop more
        </Link>
      </div>

      {productOrders.length === 0 ? (
        <div className="empty-state mt-6">
          <p className="text-navy-700">No product orders yet.</p>
          <Link href="/shop" className="btn-secondary">
            Explore shop
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <ul className="mt-4">
          {productOrders.map((o, i) => {
            const isCancellable = [
              "PENDING_PAYMENT",
              "PAYMENT_COMPLETED",
              "ORDER_CONFIRMED",
              "PROCESSING",
              "PACKED",
              "READY_FOR_PICKUP",
            ].includes(o.status);
            const latestRefund = o.refunds?.[0] || o.payments?.flatMap((p) => p.refunds || [])?.[0];
            const paidPmt = (o.payments || []).find((p) => p.status === "SUCCESS" || p.status === "REFUNDED");

            return (
              <li key={o.id} className="rise ruled mt-6 space-y-3 pb-2" style={{ "--i": i } as React.CSSProperties}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h3 className="text-2xl font-extrabold text-navy-900 tabular">{formatINR(o.totalAmount)}</h3>
                  <p
                    className={`font-semibold ${
                      o.status === "PAYMENT_COMPLETED" || o.status === "REFUND_INITIATED"
                        ? "text-amber-800"
                        : o.status === "CANCELLED"
                        ? "text-red-700"
                        : o.status === "REFUNDED" || o.status === "DELIVERED" || o.status === "ORDER_CONFIRMED"
                        ? "text-emerald-800"
                        : "text-primary-700"
                    }`}
                  >
                    {o.status === "PAYMENT_COMPLETED"
                      ? "Awaiting admin call"
                      : o.status === "REFUND_INITIATED"
                      ? "Refund in progress"
                      : statusLabel(o.status)}
                  </p>
                </div>
                <p className="text-sm text-slate-600">
                  <span className="tabular font-semibold text-navy-900">{o.orderNumber}</span>, ordered on {formatDate(o.createdAt)}
                </p>
                <p className="text-navy-700">
                  {o.items?.length || 1} products. {o.deliveryType === "STORE_PICKUP" ? "Store pickup" : "Doorstep delivery"}, delivery charge {o.deliveryFee > 0 ? formatINR(o.deliveryFee) : "free"}.
                </p>

                {o.status === "PAYMENT_COMPLETED" && (
                  <p className="text-navy-700">
                    Payment received. Admin will call <strong className="whitespace-nowrap">+91 {customer.phone}</strong> shortly to confirm delivery before placing your order.
                  </p>
                )}

                {o.status === "REFUND_INITIATED" && (
                  <p className="text-navy-700 break-words">
                    Order cancelled. {formatINR(o.totalAmount)} will be returned to{" "}
                    <strong>{latestRefund?.customerUpiId || paidPmt?.customerUpiId || "your UPI account"}</strong> in 2-3 working days.
                  </p>
                )}

                {o.status === "REFUNDED" && (
                  <p className="text-navy-700 break-words">
                    {formatINR(latestRefund?.amount || o.totalAmount)} refunded to{" "}
                    <strong>{latestRefund?.customerUpiId || "your account"}</strong>
                    {latestRefund?.gatewayRefundId ? ` (Ref: ${latestRefund.gatewayRefundId})` : ""}.
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <Link href={`/track?orderNumber=${o.orderNumber}&phone=${customer.phone}`} className="btn-secondary">
                    Track order
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <a
                    href={buildWhatsAppSupportUrl({
                      whatsappNumber,
                      customerName: customer.name,
                      customerPhone: customer.phone,
                      orderNumber: o.orderNumber,
                      message: "I have a question regarding this product order.",
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 font-semibold text-emerald-800 underline"
                  >
                    <WhatsAppIcon className="w-4 h-4" />
                    WhatsApp
                  </a>
                  {isCancellable && (
                    <button
                      type="button"
                      onClick={() => openCancelOrderModal(o)}
                      className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-red-700 underline"
                    >
                      <X className="w-4 h-4" />
                      Cancel order
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
