import { formatINR } from "@/lib/utils";
import type { TrackedOrder } from "./types";

interface OrderItemsSummaryProps {
  orderData: TrackedOrder;
}

export function OrderItemsSummary({
  orderData,
}: OrderItemsSummaryProps) {
  return (
    <section className="ruled">
      <h3 className="text-xl font-bold text-navy-900">Items</h3>
      <ul className="mt-2 divide-y divide-slate-200">
        {orderData.items?.map((it) => (
          <li key={it.id} className="flex justify-between gap-6 py-3">
            <span>
              <span className="font-semibold text-navy-900">{it.productName}</span>
              <span className="ml-2 text-sm text-slate-600">Qty: {it.quantity}</span>
            </span>
            <span className="font-semibold text-navy-900 tabular">{formatINR(it.total)}</span>
          </li>
        ))}
      </ul>

      <dl className="space-y-2 border-t-2 border-navy-900 pt-3 tabular">
        <div className="flex justify-between">
          <dt className="text-slate-600">Subtotal</dt>
          <dd className="text-navy-900">{formatINR(orderData.subtotal)}</dd>
        </div>
        {orderData.discount > 0 && (
          <div className="flex justify-between text-emerald-800">
            <dt>Coupon discount</dt>
            <dd>-{formatINR(orderData.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-slate-600">Delivery charge</dt>
          <dd className="text-navy-900">{orderData.deliveryFee > 0 ? formatINR(orderData.deliveryFee) : "Free"}</dd>
        </div>
        <div className="flex items-baseline justify-between pt-2 font-extrabold text-navy-900">
          <dt>Total amount</dt>
          <dd className="text-2xl">{formatINR(orderData.totalAmount)}</dd>
        </div>
      </dl>
    </section>
  );
}
