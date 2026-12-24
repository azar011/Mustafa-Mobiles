import type { BookingStep } from "./types";

interface StepProgressProps {
  step: BookingStep;
}

const STEP_LABELS = ["Device", "Problem", "Address", "Coverage", "Review request", "Requested"];

export function StepProgress({
  step,
}: StepProgressProps) {
  return (
    <div>
      <p className="text-sm text-slate-600 tabular">
        Step {step} of 6: <span className="font-semibold text-navy-900">{STEP_LABELS[step - 1]}</span>
      </p>
      <div
        role="progressbar"
        aria-label="Booking progress"
        aria-valuemin={1}
        aria-valuemax={6}
        aria-valuenow={step}
        className="mt-2 h-2 rounded-full bg-slate-200 overflow-hidden"
      >
        <div
          className="h-full w-full origin-left bg-primary transition-transform duration-700 ease-out"
          style={{ transform: `scaleX(${step / 6})` }}
        />
      </div>
    </div>
  );
}
