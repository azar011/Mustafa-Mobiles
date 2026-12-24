import { CheckCircle2, CreditCard, XCircle } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { statusLabel } from "./constants";
import type { PaymentKind, TrackedBooking } from "./types";

interface QuotationSectionProps {
  quotation: NonNullable<TrackedBooking["quotation"]>;
  bookingData: TrackedBooking;
  decisionNotes: string;
  setDecisionNotes: (value: string) => void;
  handleQuotationDecision: (approved: boolean) => void;
  submittingDecision: boolean;
  handleInitiatePayment: (type: PaymentKind) => void;
  generatingPayment: boolean;
}

export function QuotationSection({
  quotation,
  bookingData,
  decisionNotes,
  setDecisionNotes,
  handleQuotationDecision,
  submittingDecision,
  handleInitiatePayment,
  generatingPayment,
}: QuotationSectionProps) {
  return (
    <section className="ruled space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-xl font-bold text-navy-900">Repair quotation</h3>
        <p
          className={`font-semibold ${
            quotation.isApproved === true
              ? "text-emerald-800"
              : quotation.isApproved === false
              ? "text-red-700"
              : "text-amber-800"
          }`}
        >
          {quotation.isApproved === true
            ? "Approved by you"
            : quotation.isApproved === false
            ? "Declined by you"
            : "Awaiting your approval"}
        </p>
      </div>

      <ul className="divide-y divide-slate-200">
        {quotation.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-6 py-3">
            <span>
              <span className="font-semibold text-navy-900">{item.description}</span>
              <span className="ml-2 text-sm text-slate-600">({statusLabel(item.itemType)})</span>
            </span>
            <span className="font-semibold text-navy-900 tabular">{formatINR(item.total)}</span>
          </li>
        ))}
      </ul>

      <div className="flex items-baseline justify-between gap-4 border-t-2 border-navy-900 pt-3">
        <span className="font-semibold text-navy-900">Total repair estimate</span>
        <span className="font-display text-4xl font-extrabold text-navy-900 tabular">
          {formatINR(quotation.totalAmount)}
        </span>
      </div>

      {/* Approved: paid, or pay online */}
      {quotation.isApproved === true && (() => {
        const repairPayment = bookingData.payments?.find(
          (p) => p.paymentType === "REPAIR_QUOTATION" && p.status === "SUCCESS"
        );
        if (repairPayment) {
          return (
            <div>
              <p className="font-semibold text-emerald-800">Repair payment completed online</p>
              <p className="text-sm text-slate-600 break-all">
                {formatINR(quotation.totalAmount)} verified via {repairPayment.method || "UPI"}. Ref: {repairPayment.gatewayPaymentId || repairPayment.paymentNumber}
              </p>
            </div>
          );
        }
        return (
          <div className="space-y-3">
            <p className="text-navy-700">
              <strong className="text-navy-900">Repair amount due: {formatINR(quotation.totalAmount)}.</strong>{" "}
              Pay online now with UPI / GPay / Card, or pay upon doorstep device delivery.
            </p>
            <button
              type="button"
              onClick={() => handleInitiatePayment("REPAIR_QUOTATION")}
              disabled={generatingPayment}
              className="btn-primary w-full sm:w-auto"
            >
              <CreditCard className="w-4 h-4" />
              Pay {formatINR(quotation.totalAmount)} online
            </button>
          </div>
        );
      })()}

      {quotation.isApproved === null && (
        <div className="space-y-3">
          <div>
            <label htmlFor="quote-notes" className="field-label">
              Notes or questions for our technician <span className="font-normal text-slate-600">(optional)</span>
            </label>
            <input
              id="quote-notes"
              type="text"
              value={decisionNotes}
              onChange={(e) => setDecisionNotes(e.target.value)}
              className="field"
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => handleQuotationDecision(true)}
              disabled={submittingDecision}
              className="btn-primary"
            >
              <CheckCircle2 className="w-4 h-4" />
              Approve repair and pay online
            </button>
            <button
              type="button"
              onClick={() => handleQuotationDecision(false)}
              disabled={submittingDecision}
              className="btn-secondary"
            >
              <XCircle className="w-4 h-4" />
              Decline repair
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
