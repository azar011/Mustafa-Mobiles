import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatINR, formatDate } from "@/lib/utils";
import { buildWhatsAppSupportUrl } from "@/lib/whatsapp";
import { statusLabel } from "@/components/track/constants";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import type { AccountCustomer, BookingSummary } from "./types";

interface BookingsTabProps {
  customer: AccountCustomer;
  serviceBookings: BookingSummary[];
  whatsappNumber: string;
}

export function BookingsTab({
  customer,
  serviceBookings,
  whatsappNumber,
}: BookingsTabProps) {
  return (
    <div>
      <h2 className="section-title">Your repairs</h2>

      {serviceBookings.length === 0 ? (
        <div className="empty-state mt-6">
          <p className="text-navy-700">No service bookings yet. Book a doorstep collection within 20 KM.</p>
          <Link href="/book-service" className="btn-secondary">
            Book repair now
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <ul className="mt-4">
          {serviceBookings.map((b, i) => {
            const isCancelled = b.status === "CANCELLED";
            return (
              <li key={b.id} className="rise ruled mt-6 space-y-3 pb-2" style={{ "--i": i } as React.CSSProperties}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h3 className="text-xl font-bold text-navy-900 break-words">
                    {b.brand} {b.model}
                  </h3>
                  <p
                    className={`font-semibold ${
                      isCancelled
                        ? "text-red-700"
                        : b.status === "PICKUP_REQUESTED"
                        ? "text-amber-800"
                        : b.status === "PICKUP_ASSIGNED" || b.status === "DELIVERED"
                        ? "text-emerald-800"
                        : "text-primary-700"
                    }`}
                  >
                    {isCancelled
                      ? "Pickup rejected"
                      : b.status === "PICKUP_REQUESTED"
                      ? "Awaiting admin call"
                      : b.status === "PICKUP_ASSIGNED"
                      ? "Pickup accepted"
                      : statusLabel(b.status)}
                  </p>
                </div>
                <p className="text-sm text-slate-600">
                  <span className="tabular font-semibold text-navy-900">{b.bookingNumber}</span>, created {formatDate(b.createdAt)}, <span className="tabular">{b.distanceKm} KM</span>
                </p>
                <p className="text-navy-700 break-words">
                  <span className="font-semibold text-navy-900">{b.serviceCategory?.name || b.problemCategory}</span>
                  {b.problemDescription && `: ${b.problemDescription}`}
                </p>

                {b.status === "PICKUP_REQUESTED" && (
                  <p className="text-navy-700">
                    Admin received your pickup request and will call <strong className="whitespace-nowrap">+91 {customer.phone}</strong> shortly to confirm and accept or reject the pickup.
                  </p>
                )}

                {b.status === "PICKUP_ASSIGNED" && (
                  <p className="text-navy-700">
                    Pickup accepted by Mustafa Mobiles! Our team is scheduled to collect your device.{!b.pickupFeePaid ? ` Pickup fee (${formatINR(b.pickupFee)}) can be paid online in Track or at doorstep.` : ""}
                  </p>
                )}

                {isCancelled && (
                  <p className="text-navy-700">
                    <span className="font-semibold text-red-700">Reason: </span>
                    {b.statusHistory?.find((h) => h.status === "CANCELLED")?.comment ||
                      b.inspectionNotes ||
                      "Pickup request was rejected by admin."}
                  </p>
                )}

                {b.quotation && (
                  <p className="flex flex-wrap items-baseline gap-x-3">
                    <span className="text-slate-600">Repair estimate</span>
                    <span className="text-2xl font-extrabold text-navy-900 tabular">{formatINR(b.quotation.totalAmount)}</span>
                    <span className="text-sm font-semibold text-navy-700">
                      {b.quotation.isApproved ? "Approved by you" : b.quotation.isApproved === false ? "Declined by you" : "Review pending"}
                    </span>
                  </p>
                )}

                {isCancelled && b.pickupFeePaid ? (
                  (() => {
                    const pickupPayment = (b.payments || []).find(
                      (p) => p.paymentType === "PICKUP_FEE" || p.amount === b.pickupFee
                    );
                    const refundRecord =
                      pickupPayment?.refunds?.[0] ||
                      (b.payments || []).flatMap((p) => p.refunds || [])[0];
                    const isRefundCompleted =
                      refundRecord?.status === "PROCESSED" || pickupPayment?.status === "REFUNDED";

                    const customerUpi =
                      b.customerUpiId ||
                      pickupPayment?.customerUpiId ||
                      refundRecord?.customerUpiId ||
                      (pickupPayment?.metadata as any)?.customerUpiId ||
      null;

                    return (
                      <p className={`text-sm font-semibold break-words ${isRefundCompleted ? "text-emerald-800" : "text-primary-700"}`}>
                        Pickup fee ({formatINR(b.pickupFee)}) {isRefundCompleted ? "refunded" : "returning in 2-3 working days"}
                        {customerUpi && <span className="ml-1">({customerUpi})</span>}
                      </p>
                    );
                  })()
                ) : (
                  <p className={`text-sm font-semibold ${b.pickupFeePaid ? "text-emerald-800" : "text-slate-600"}`}>
                    {b.pickupFeePaid ? "Pickup fee paid" : "Pickup fee unpaid"}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <Link href={`/track?bookingNumber=${b.bookingNumber}&phone=${customer.phone}`} className="btn-secondary">
                    Track status
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <a
                    href={buildWhatsAppSupportUrl({
                      whatsappNumber,
                      customerName: customer.name,
                      customerPhone: customer.phone,
                      bookingNumber: b.bookingNumber,
                      deviceLabel: `${b.brand} ${b.model}`,
                      bookingStatus: b.status,
                      message: "I have a question regarding this service booking.",
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 font-semibold text-emerald-800 underline"
                  >
                    <WhatsAppIcon className="w-4 h-4" />
                    WhatsApp
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
