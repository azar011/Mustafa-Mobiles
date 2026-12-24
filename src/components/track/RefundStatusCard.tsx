import { formatINR, formatDate } from "@/lib/utils";
import type { TrackedBooking } from "./types";

interface RefundStatusCardProps {
  bookingData: TrackedBooking;
}

export function RefundStatusCard({
  bookingData,
}: RefundStatusCardProps) {
  const pickupPayment = (bookingData.payments || []).find(
    (p) => p.paymentType === "PICKUP_FEE" || p.amount === bookingData.pickupFee
  );
  const refundRecord =
    pickupPayment?.refunds?.[0] ||
    (bookingData.payments || []).flatMap((p) => p.refunds || [])[0];
  const isRefundCompleted =
    refundRecord?.status === "PROCESSED" || pickupPayment?.status === "REFUNDED";
  const customerUpi =
    bookingData.customerUpiId ||
    pickupPayment?.customerUpiId ||
    refundRecord?.customerUpiId ||
    (pickupPayment?.metadata as any)?.customerUpiId ||
      null;

  if (isRefundCompleted) {
    return (
      <div className="ruled space-y-2">
        <h3 className="text-xl font-bold text-emerald-800">Pickup fee refunded</h3>
        <p className="font-display text-4xl font-extrabold text-navy-900 tabular">{formatINR(bookingData.pickupFee)}</p>
        <p className="text-navy-700 break-words">
          Your pickup fee has been paid back to your UPI account
          {customerUpi && <strong className="ml-1 tabular">({customerUpi})</strong>}.
        </p>
        {refundRecord?.gatewayRefundId && (
          <p className="text-sm text-slate-600 break-all">Reference: {refundRecord.gatewayRefundId}</p>
        )}
        {refundRecord?.processedAt && (
          <p className="text-sm text-slate-600">Refunded on: {formatDate(refundRecord.processedAt)}</p>
        )}
      </div>
    );
  }

  return (
    <div className="ruled space-y-2">
      <h3 className="text-xl font-bold text-primary-700">Pickup fee return in progress</h3>
      <p className="font-display text-4xl font-extrabold text-navy-900 tabular">{formatINR(bookingData.pickupFee)}</p>
      <p className="text-navy-700 break-words">
        Since this doorstep request was cancelled, your paid pickup fee will be returned to your UPI account
        {customerUpi && <strong className="ml-1 tabular">({customerUpi})</strong>} within <strong>2 to 3 working days</strong>.
      </p>
      <p className="text-sm text-slate-600">
        The shop sends the refund and may call you to confirm your UPI ID. If you do not receive the amount after 3 working days, please contact Mustafa Mobiles at <strong className="whitespace-nowrap">+91 63801 66056</strong>.
      </p>
    </div>
  );
}
