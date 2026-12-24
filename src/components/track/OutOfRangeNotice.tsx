import { Navigation } from "lucide-react";
import type { TrackedBooking } from "./types";

interface OutOfRangeNoticeProps {
  bookingData: TrackedBooking;
}

export function OutOfRangeNotice({
  bookingData,
}: OutOfRangeNoticeProps) {
  return (
    <div className="ruled space-y-3">
      <h3 className="text-xl font-bold text-amber-800">
        Distance exceeds our 20 KM limit ({bookingData.distanceKm} KM)
      </h3>
      <p className="text-navy-700">
        Our doorstep pickup and delivery service is strictly available only within 20 KM of Mustafa Mobile. Since your device was registered beyond 20 KM, please visit our shop in Tiruchirappalli to drop off or collect your device.
      </p>
      <p className="text-slate-600">
        No. 5, Maraimalai Adigal Street, Near PKM Sports, Subramaniyapuram, Sangillyandapuram, Tiruchirappalli - 620020
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <a href="https://maps.app.goo.gl/b7Yb9sz7X8rMwiSX6" target="_blank" rel="noreferrer" className="btn-secondary">
          <Navigation className="w-4 h-4" />
          Get directions
        </a>
        <a href="tel:+916380166056" className="btn-secondary">Call shop</a>
      </div>
    </div>
  );
}
