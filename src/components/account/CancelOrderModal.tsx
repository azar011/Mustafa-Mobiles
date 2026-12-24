import { Loader2, X } from "lucide-react";
import { formatINR } from "@/lib/utils";
import type { OrderSummary } from "./types";

interface CancelOrderModalProps {
  cancelOrderTarget: OrderSummary;
  setCancelOrderTarget: (order: null) => void;
  cancelOrderReason: string;
  setCancelOrderReason: (value: string) => void;
  cancelOrderUpi: string;
  setCancelOrderUpi: (value: string) => void;
  cancellingOrder: boolean;
  handleConfirmCancelOrder: () => void;
}

export function CancelOrderModal({
  cancelOrderTarget,
  setCancelOrderTarget,
  cancelOrderReason,
  setCancelOrderReason,
  cancelOrderUpi,
  setCancelOrderUpi,
  cancellingOrder,
  handleConfirmCancelOrder,
}: CancelOrderModalProps) {
  const isPaid = (cancelOrderTarget.payments || []).some((p) => p.status === "SUCCESS");

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-title"
        className="rise max-h-[90dvh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-md p-5 sm:p-6 space-y-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 id="cancel-title" className="text-xl font-bold text-navy-900 break-words">
              Cancel order {cancelOrderTarget.orderNumber}
            </h3>
            <p className="text-slate-600 tabular">Amount: {formatINR(cancelOrderTarget.totalAmount)}</p>
          </div>
          <button
            type="button"
            onClick={() => setCancelOrderTarget(null)}
            aria-label="Close"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <label htmlFor="cancel-reason" className="field-label">Cancellation reason</label>
          <input
            id="cancel-reason"
            type="text"
            value={cancelOrderReason}
            onChange={(e) => setCancelOrderReason(e.target.value)}
            className="field"
          />
        </div>

        {isPaid && (
          <div>
            <label htmlFor="cancel-upi" className="field-label">UPI ID for refund ({formatINR(cancelOrderTarget.totalAmount)})</label>
            <input
              id="cancel-upi"
              type="text"
              value={cancelOrderUpi}
              onChange={(e) => setCancelOrderUpi(e.target.value)}
              placeholder="e.g. name@okaxis"
              className="field"
            />
            <p className="mt-1.5 text-sm text-slate-600">Required. We send the money to this UPI ID within 2-3 working days.</p>
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <button type="button" onClick={() => setCancelOrderTarget(null)} className="btn-secondary">
            Keep order
          </button>
          <button
            type="button"
            disabled={cancellingOrder || (isPaid && !cancelOrderUpi.trim())}
            onClick={handleConfirmCancelOrder}
            className="btn-primary !bg-red-700 hover:!bg-red-800"
          >
            {cancellingOrder && <Loader2 className="w-4 h-4 animate-spin" />}
            {cancellingOrder ? "Cancelling..." : "Confirm cancellation"}
          </button>
        </div>
      </div>
    </div>
  );
}
