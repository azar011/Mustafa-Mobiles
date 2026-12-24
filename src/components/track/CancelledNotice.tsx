import { Navigation, Phone } from "lucide-react";
import { RefundStatusCard } from "./RefundStatusCard";
import type { TrackedBooking } from "./types";

interface CancelledNoticeProps {
  bookingData: TrackedBooking;
}

export function CancelledNotice({
  bookingData,
}: CancelledNoticeProps) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-lg text-navy-700 max-w-2xl">
          Mustafa Mobiles has closed this doorstep pickup or repair request.
        </p>
        <p className="mt-4 text-sm font-semibold text-slate-600">Reason from the shop</p>
        <p className="text-xl font-semibold text-navy-900">
          {bookingData.statusHistory?.find((h) => h.status === "CANCELLED")?.comment ||
            bookingData.inspectionNotes ||
            "Pickup request rejected by shop administration."}
        </p>
      </div>

      {bookingData.pickupFeePaid && <RefundStatusCard bookingData={bookingData} />}

      <div className="ruled space-y-3">
        <h3 className="text-xl font-bold text-navy-900">You can still walk in</h3>
        <p className="text-navy-700">
          If your location exceeds our 20 KM doorstep boundary or your device is defective beyond regular mobile service, you are welcome to bring your smartphone directly to our repair center:
        </p>
        <p className="font-semibold text-navy-900">
          Mustafa Mobiles, No. 5, Maraimalai Adigal Street, Near PKM Sports, Subramaniyapuram, Trichy - 620020.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <a href="tel:+916380166056" className="btn-primary">
            <Phone className="w-4 h-4" />
            Call +91 63801 66056
          </a>
          <a href="https://maps.app.goo.gl/b7Yb9sz7X8rMwiSX6" target="_blank" rel="noreferrer" className="btn-secondary">
            <Navigation className="w-4 h-4" />
            Get directions
          </a>
        </div>
      </div>
    </div>
  );
}
