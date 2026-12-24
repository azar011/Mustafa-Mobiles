import { ArrowRight } from "lucide-react";
import { DEVICE_TYPES } from "./constants";
import type { BookingStep } from "./types";

interface DeviceStepProps {
  deviceType: string;
  setDeviceType: (value: string) => void;
  brand: string;
  setBrand: (value: string) => void;
  model: string;
  setModel: (value: string) => void;
  setError: (error: string | null) => void;
  setStep: (step: BookingStep) => void;
}

export function DeviceStep({
  deviceType,
  setDeviceType,
  brand,
  setBrand,
  model,
  setModel,
  setError,
  setStep,
}: DeviceStepProps) {
  return (
    <div className="step-in space-y-7">
      <h2 className="section-title">Which phone is it?</h2>

      <fieldset>
        <legend className="field-label">Device type *</legend>
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          {DEVICE_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={deviceType === type}
              onClick={() => setDeviceType(type)}
              className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left text-sm font-semibold transition-colors ${
                deviceType === type
                  ? "border-primary bg-primary text-white"
                  : "border-slate-200 bg-white text-navy-900 hover:border-navy-900"
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="bk-brand" className="field-label">Mobile brand *</label>
        <input
          id="bk-brand"
          type="text"
          required
          placeholder="e.g. Apple, Samsung, OnePlus"
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          className="field"
        />
      </div>

      <div>
        <label htmlFor="bk-model" className="field-label">
          Mobile model <span className="font-normal text-slate-600">(optional)</span>
        </label>
        <input
          id="bk-model"
          type="text"
          placeholder="e.g. iPhone 15, Galaxy A35"
          value={model}
          onChange={(e) => setModel(e.target.value)}
          className="field"
        />
        <p className="mt-1.5 text-sm text-slate-600">Leave blank if you do not know it.</p>
      </div>

      <button
        type="button"
        onClick={() => {
          if (!brand.trim()) {
            setError("Please enter your mobile brand (e.g. Samsung, Apple).");
            return;
          }
          setError(null);
          setStep(2);
        }}
        className="btn-primary w-full sm:w-auto"
      >
        Continue to problem details
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
