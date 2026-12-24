import Link from "next/link";
import { ArrowRight, Printer } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { BOOK_SERVICE_DRAFT_KEY } from "./constants";
import type { ConfirmedBooking } from "./types";

interface ConfirmationStepProps {
  confirmedBooking: ConfirmedBooking;
  brand: string;
  model: string;
  customerName: string;
  customerPhone: string;
  configuredPickupFee: number;
  doorNo: string;
  street: string;
  area: string;
  city: string;
  pincode: string;
  handleResetBookingDraft: () => void;
}

export function ConfirmationStep({
  confirmedBooking,
  brand,
  model,
  customerName,
  customerPhone,
  configuredPickupFee,
  doorNo,
  street,
  area,
  city,
  pincode,
  handleResetBookingDraft,
}: ConfirmationStepProps) {
  return (
    <div className="step-in space-y-7">
      <div>
        <h2 className="section-title">Request sent. We will call you.</h2>
        <p className="mt-3 text-navy-700 leading-relaxed">
          Your pickup request for <strong>{brand} {model}</strong> has been sent to Mustafa Mobiles. Our admin will call you on <strong className="whitespace-nowrap">+91 {customerPhone}</strong> to confirm and accept or reject your pickup.
        </p>
        <p className="mt-5 text-sm text-slate-600">Booking number</p>
        <p className="font-display text-3xl sm:text-4xl font-extrabold text-navy-900 tabular break-words">
          {confirmedBooking.bookingNumber}
        </p>
        <p className="mt-1 font-semibold text-amber-800">Awaiting admin confirmation call</p>
      </div>

      <dl className="ruled !pt-2 divide-y divide-slate-200">
        <div className="flex justify-between gap-6 py-3">
          <dt className="text-slate-600">Customer name</dt>
          <dd className="text-right font-semibold text-navy-900">{customerName}</dd>
        </div>
        <div className="flex justify-between gap-6 py-3">
          <dt className="text-slate-600">Mobile number</dt>
          <dd className="text-right font-semibold text-navy-900 tabular">+91 {customerPhone}</dd>
        </div>
        <div className="flex justify-between gap-6 py-3">
          <dt className="text-slate-600">Device</dt>
          <dd className="text-right font-semibold text-navy-900">{brand} {model}</dd>
        </div>
        <div className="flex justify-between gap-6 py-3">
          <dt className="text-slate-600">Distance</dt>
          <dd className="text-right font-semibold text-navy-900 tabular">{confirmedBooking.distanceKm} KM</dd>
        </div>
        <div className="flex justify-between gap-6 py-3">
          <dt className="text-slate-600">Pickup fee</dt>
          <dd className="text-right font-semibold text-navy-900 tabular">{formatINR(confirmedBooking.pickupFee || configuredPickupFee)} (after confirmation)</dd>
        </div>
        <div className="flex justify-between gap-6 py-3">
          <dt className="text-slate-600">Pickup address</dt>
          <dd className="text-right font-semibold text-navy-900">{doorNo}, {street ? `${street}, ` : ""}{area}, {city} - {pincode}</dd>
        </div>
      </dl>

      <div className="flex flex-col sm:flex-row gap-3">
        <Link href={`/track?bookingNumber=${confirmedBooking.bookingNumber}&phone=${customerPhone}`} className="btn-primary">
          Track booking
          <ArrowRight className="w-4 h-4" />
        </Link>
        <button type="button" onClick={() => window.print()} className="btn-secondary">
          <Printer className="w-4 h-4" />
          Print receipt
        </button>
      </div>

      <div className="flex flex-wrap gap-x-6">
        <button type="button" onClick={handleResetBookingDraft} className="min-h-11 font-semibold text-primary-700 underline">
          Book another service
        </button>
        <Link
          href="/"
          onClick={() => {
            try {
              sessionStorage.removeItem(BOOK_SERVICE_DRAFT_KEY);
            } catch {}
          }}
          className="inline-flex min-h-11 items-center font-semibold text-primary-700 underline"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
