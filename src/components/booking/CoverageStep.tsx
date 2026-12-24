import Link from "next/link";
import { ArrowRight, ArrowLeft, Navigation, Phone } from "lucide-react";
import { formatINR } from "@/lib/utils";
import type { DistanceValidationResult } from "@/lib/distance";
import type { BookingStep } from "./types";

interface CoverageStepProps {
  distanceResult: DistanceValidationResult;
  doorNo: string;
  area: string;
  pincode: string;
  configuredPickupFee: number;
  setStep: (step: BookingStep) => void;
}

export function CoverageStep({
  distanceResult,
  doorNo,
  area,
  pincode,
  configuredPickupFee,
  setStep,
}: CoverageStepProps) {
  return (
    <div className="step-in space-y-7">
      <div>
        <h2 className="section-title">
          {distanceResult.allowed ? "We can pick it up" : "Outside our pickup area"}
        </h2>
        <p className="mt-4 font-display text-6xl sm:text-7xl font-extrabold leading-none text-navy-900 tabular">
          {distanceResult.distanceKm} <span className="text-2xl">KM</span>
        </p>
        <p className="mt-2 text-slate-600">
          Driving distance from Mustafa Mobile shop. Our service limit is 20 KM.
        </p>
      </div>

      {distanceResult.allowed ? (
        <>
          <dl className="ruled divide-y divide-slate-200">
            <div className="flex justify-between gap-6 pb-3">
              <dt className="text-slate-600">Pickup from</dt>
              <dd className="text-right font-semibold text-navy-900">{doorNo}, {area}, {pincode}</dd>
            </div>
            <div className="flex justify-between gap-6 py-3">
              <dt className="text-slate-600">Estimated technician arrival</dt>
              <dd className="text-right font-semibold text-navy-900 tabular">~{distanceResult.durationMinutes} minutes</dd>
            </div>
            <div className="flex items-baseline justify-between gap-6 pt-3">
              <dt className="text-slate-600">Doorstep pickup fee</dt>
              <dd className="text-2xl font-extrabold text-navy-900 tabular">{formatINR(configuredPickupFee)}</dd>
            </div>
          </dl>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
            <button type="button" onClick={() => setStep(3)} className="btn-secondary">
              <ArrowLeft className="w-4 h-4" />
              Change address
            </button>
            <button type="button" onClick={() => setStep(5)} className="btn-primary">
              Review and request pickup
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="ruled space-y-2">
            <p className="text-navy-900">
              Sorry! Our doorstep pickup and delivery service is currently available only within 20 KM of Mustafa Mobile.
              Please visit our shop to get your device serviced.
            </p>
            <p className="text-slate-600">{distanceResult.shopAddress}</p>
            <div className="flex flex-wrap gap-x-6">
              <a href="tel:+916380166056" className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary-700 underline">
                <Phone className="w-4 h-4" />
                Call +91 63801 66056
              </a>
              <Link href="/contact" className="inline-flex min-h-11 items-center font-semibold text-primary-700 underline">
                View shop location
              </Link>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
            <button type="button" onClick={() => setStep(3)} className="btn-secondary">
              <ArrowLeft className="w-4 h-4" />
              Try another address
            </button>
            <a href={distanceResult.directionsUrl} target="_blank" rel="noreferrer" className="btn-primary">
              <Navigation className="w-4 h-4" />
              Open Google Maps directions
            </a>
          </div>
        </>
      )}
    </div>
  );
}
