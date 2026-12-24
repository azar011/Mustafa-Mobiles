import { formatDate } from "@/lib/utils";
import type { TrackedBooking } from "./types";

interface AuditTrailProps {
  bookingData: TrackedBooking;
}

export function AuditTrail({
  bookingData,
}: AuditTrailProps) {
  return (
    <section className="ruled">
      <h3 className="text-xl font-bold text-navy-900">Activity log</h3>
      <ul className="mt-2 divide-y divide-slate-200">
        {bookingData.statusHistory?.map((h) => (
          <li key={h.id} className="py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="font-semibold text-navy-900">{h.title}</span>
              <span className="text-sm text-slate-600 tabular">{formatDate(h.createdAt)}</span>
            </div>
            {h.comment && <p className="mt-0.5 text-slate-600">{h.comment}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
