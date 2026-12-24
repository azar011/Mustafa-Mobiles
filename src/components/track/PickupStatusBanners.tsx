import { formatINR } from "@/lib/utils";
import type { PaymentKind, TrackedBooking } from "./types";

interface PickupStatusBannersProps {
  bookingData: TrackedBooking;
  handleInitiatePayment: (type: PaymentKind) => void;
  generatingPayment: boolean;
}

export function PickupStatusBanners({
  bookingData,
  handleInitiatePayment,
  generatingPayment,
}: PickupStatusBannersProps) {
  return (
    <>
      {bookingData.status === "PICKUP_REQUESTED" && (
        <p className="text-lg text-navy-700 max-w-2xl">
          Mustafa Mobiles has received your pickup request. Our admin will call <strong className="whitespace-nowrap">+91 {bookingData.customer?.phone}</strong> to confirm your device details and either <strong>accept</strong> or <strong>reject</strong> the pickup.
        </p>
      )}

      {bookingData.status === "PICKUP_ASSIGNED" && (
        <div className="space-y-4">
          <p className="text-lg text-navy-700 max-w-2xl">
            Admin confirmed and accepted your pickup! Our technician is scheduled to collect your {bookingData.brand} {bookingData.model}.
          </p>
          {!bookingData.pickupFeePaid && (
            <button
              type="button"
              onClick={() => handleInitiatePayment("PICKUP_FEE")}
              disabled={generatingPayment}
              className="btn-primary w-full sm:w-auto"
            >
              Pay pickup fee ({formatINR(bookingData.pickupFee)})
            </button>
          )}
        </div>
      )}
    </>
  );
}
