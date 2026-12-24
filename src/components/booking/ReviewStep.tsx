import { ArrowLeft, Loader2 } from "lucide-react";
import { formatINR } from "@/lib/utils";
import type { DistanceValidationResult } from "@/lib/distance";
import type { BookingStep } from "./types";

interface ReviewStepProps {
  distanceResult: DistanceValidationResult | null;
  configuredPickupFee: number;
  customerPhone: string;
  handleProceedToPayment: () => void;
  isSubmitting: boolean;
  setStep: (step: BookingStep) => void;
}

export function ReviewStep({
  distanceResult,
  configuredPickupFee,
  customerPhone,
  handleProceedToPayment,
  isSubmitting,
  setStep,
}: ReviewStepProps) {
  return (
    <div className="step-in space-y-7">
      <div>
        <h2 className="section-title">Review and request pickup</h2>
        <p className="mt-1 text-slate-600">
          Our admin will call you to confirm, then accept or reject the pickup.
        </p>
      </div>

      <div>
        <p className="text-sm font-semibold text-slate-600">Amount payable now</p>
        <p className="font-display text-6xl font-extrabold leading-none text-navy-900 tabular">₹0.00</p>
      </div>

      <dl className="ruled divide-y divide-slate-200">
        <div className="flex justify-between gap-6 pb-4">
          <dt>
            <span className="block font-semibold text-navy-900">Doorstep pickup charge</span>
            <span className="block text-sm text-slate-600 tabular">
              {distanceResult?.distanceKm || 5.0} KM from the shop. Pay after admin confirmation, online or at doorstep.
            </span>
          </dt>
          <dd className="text-xl font-extrabold text-navy-900 tabular">{formatINR(configuredPickupFee)}</dd>
        </div>
        <div className="flex justify-between gap-6 py-4">
          <dt>
            <span className="block font-semibold text-navy-900">Inspection and repair charges</span>
            <span className="block text-sm text-slate-600">Quotation sent after inspection; approved by you before fixing.</span>
          </dt>
          <dd className="text-right text-sm font-semibold text-navy-900">Quoted after check</dd>
        </div>
      </dl>

      <div>
        <p className="font-semibold text-navy-900">How pickup confirmation works</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-navy-700">
          <li>Submit your pickup request with ₹0 upfront.</li>
          <li>
            Our admin calls <strong className="whitespace-nowrap">+91 {customerPhone}</strong> to confirm the issue and pickup slot, then accepts or rejects the pickup.
          </li>
          <li>You can track the decision in your Account or Track page.</li>
        </ol>
      </div>

      <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
        <button type="button" onClick={() => setStep(4)} className="btn-secondary">
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <button type="button" onClick={handleProceedToPayment} disabled={isSubmitting} className="btn-primary">
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Submitting request...
            </>
          ) : (
            "Submit pickup request"
          )}
        </button>
      </div>
    </div>
  );
}
