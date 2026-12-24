import { Printer } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { statusLabel } from "./constants";
import type { TrackedBooking } from "./types";

interface BookingHeaderProps {
  bookingData: TrackedBooking;
}

export function BookingHeader({
  bookingData,
}: BookingHeaderProps) {
  const { status } = bookingData;
  return (
    <div className="ruled">
      <div className="flex items-start justify-between gap-4">
        <h2
          role="status"
          className={`rise min-w-0 text-4xl sm:text-5xl font-extrabold leading-tight ${
            status === "CANCELLED"
              ? "text-red-700"
              : status === "PICKUP_REQUESTED"
              ? "text-amber-800"
              : status === "PICKUP_ASSIGNED" || status === "DELIVERED"
              ? "text-emerald-800"
              : "text-navy-900"
          }`}
        >
          {status === "CANCELLED"
            ? "Pickup rejected / cancelled"
            : status === "PICKUP_REQUESTED"
            ? "Awaiting admin call"
            : status === "PICKUP_ASSIGNED"
            ? "Pickup accepted"
            : statusLabel(status)}
        </h2>
        <button
          type="button"
          onClick={() => window.print()}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-300 text-navy-900 hover:border-navy-900"
          title="Print record"
          aria-label="Print record"
        >
          <Printer className="w-4 h-4" />
        </button>
      </div>
      <p className="mt-2 text-slate-600">
        Booking <span className="font-semibold text-navy-900 tabular">{bookingData.bookingNumber}</span>, created on {formatDate(bookingData.createdAt)}
      </p>
    </div>
  );
}
