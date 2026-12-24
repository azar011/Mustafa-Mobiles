import type { PaymentWithRefunds } from "@/components/api-types";

interface PendingPaymentNoticesProps {
  payments: PaymentWithRefunds[] | undefined;
}

export function PendingPaymentNotices({
  payments,
}: PendingPaymentNoticesProps) {
  return (
    <>
      {(payments || [])
        .filter((p) => p.status === "PENDING" && p.gatewayPaymentId)
        .map((p) => (
          <p key={p.id} role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Payment of ₹{p.amount} (UTR {p.gatewayPaymentId}) is being verified by the shop.
          </p>
        ))}
    </>
  );
}
