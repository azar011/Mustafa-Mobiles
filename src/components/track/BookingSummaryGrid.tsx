import { formatINR } from "@/lib/utils";
import type { PaymentKind, TrackedBooking } from "./types";

interface BookingSummaryGridProps {
  bookingData: TrackedBooking;
  handleInitiatePayment: (type: PaymentKind) => void;
  generatingPayment: boolean;
}

export function BookingSummaryGrid({
  bookingData,
  handleInitiatePayment,
  generatingPayment,
}: BookingSummaryGridProps) {
  // The accepted-pickup banner already offers this payment as the primary action.
  const bannerOffersPayment = bookingData.status === "PICKUP_ASSIGNED";
  return (
    <section className="ruled">
      <h3 className="text-xl font-bold text-navy-900">Details</h3>
      <dl className="mt-2 divide-y divide-slate-200">
        <div className="flex justify-between gap-6 py-3">
          <dt className="text-slate-600">Device</dt>
          <dd className="text-right font-semibold text-navy-900">{bookingData.brand} {bookingData.model}</dd>
        </div>
        <div className="flex justify-between gap-6 py-3">
          <dt className="text-slate-600">Service category</dt>
          <dd className="text-right font-semibold text-navy-900">{bookingData.serviceCategory?.name || "Diagnostics"}</dd>
        </div>
        <div className="flex justify-between gap-6 py-3">
          <dt className="text-slate-600">Pickup distance</dt>
          <dd className="text-right font-semibold text-navy-900 tabular">
            {bookingData.distanceKm && bookingData.distanceKm > 0
              ? `${bookingData.distanceKm} KM`
              : "Local service area"}
            <span className={`block text-sm ${bookingData.distanceKm > 20 ? "text-amber-800" : "text-emerald-800"}`}>
              {bookingData.distanceKm > 20 ? "Exceeds 20 KM" : "Within 20 KM"}
            </span>
          </dd>
        </div>
        <div className="flex justify-between gap-6 py-3">
          <dt className="text-slate-600">Pickup fee</dt>
          <dd className="text-right">
            <span className={`block font-semibold tabular ${bookingData.pickupFeePaid ? "text-emerald-800" : "text-amber-800"}`}>
              {bookingData.pickupFeePaid
                ? `Paid ${formatINR(bookingData.pickupFee)}`
                : `Unpaid (${formatINR(bookingData.pickupFee)})`}
            </span>
            {!bookingData.pickupFeePaid && bookingData.status !== "CANCELLED" && !bannerOffersPayment && (
              <button
                type="button"
                onClick={() => handleInitiatePayment("PICKUP_FEE")}
                disabled={generatingPayment}
                className="min-h-11 font-semibold text-primary-700 underline disabled:opacity-50"
              >
                Pay ₹{bookingData.pickupFee} online
              </button>
            )}
          </dd>
        </div>
        <div className="py-3">
          <dt className="text-slate-600">Problem reported</dt>
          <dd className="mt-1 text-navy-900">{bookingData.problemDescription}</dd>
        </div>
      </dl>
    </section>
  );
}
