import { ArrowRight, ArrowLeft, Check, X } from "lucide-react";
import { getServiceImage } from "@/lib/images";
import { PROBLEM_CATEGORIES } from "./constants";
import type { BookingStep, ProblemOption } from "./types";

interface ProblemStepProps {
  dbServices: ProblemOption[];
  selectedServiceId: string;
  setSelectedServiceId: (value: string) => void;
  selectedProblem: string;
  setSelectedProblem: (value: string) => void;
  problemDescription: string;
  setProblemDescription: (value: string) => void;
  imageInput: string;
  setImageInput: (value: string) => void;
  handleAddImage: () => void;
  deviceImageUrls: string[];
  setDeviceImageUrls: (urls: string[]) => void;
  setError: (error: string | null) => void;
  setStep: (step: BookingStep) => void;
}

export function ProblemStep({
  dbServices,
  selectedServiceId,
  setSelectedServiceId,
  selectedProblem,
  setSelectedProblem,
  problemDescription,
  setProblemDescription,
  imageInput,
  setImageInput,
  handleAddImage,
  deviceImageUrls,
  setDeviceImageUrls,
  setError,
  setStep,
}: ProblemStepProps) {
  return (
    <div className="step-in space-y-7">
      <h2 className="section-title">What is wrong with it?</h2>

      <fieldset>
        <legend className="field-label">Problem category *</legend>
        <div className="grid sm:grid-cols-2 gap-2 sm:gap-3">
          {(dbServices.length > 0 ? dbServices : PROBLEM_CATEGORIES).map((prob: ProblemOption, i) => {
            const photoUrl = getServiceImage(prob.slug, prob.icon);
            const isSelected = selectedServiceId && prob.id ? selectedServiceId === prob.id : selectedProblem === prob.name;
            return (
              <button
                key={prob.id}
                type="button"
                aria-pressed={!!isSelected}
                onClick={() => {
                  setSelectedProblem(prob.name);
                  if (prob.id) setSelectedServiceId(prob.id);
                }}
                className={`rise flex min-h-16 items-center gap-3 rounded-2xl border-2 p-2 text-left transition-colors ${
                  isSelected ? "border-primary bg-primary-50" : "border-slate-200 bg-white hover:border-navy-900"
                }`}
                style={{ "--i": i } as React.CSSProperties}
              >
                <img src={photoUrl} alt="" className="w-14 h-14 rounded-xl object-cover shrink-0 bg-slate-100" />
                <span className="flex-1 min-w-0 text-sm font-semibold text-navy-900">{prob.name}</span>
                {isSelected && <Check className="w-5 h-5 shrink-0 text-primary" aria-hidden />}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label htmlFor="bk-description" className="field-label">Problem description *</label>
        <textarea
          id="bk-description"
          rows={3}
          required
          placeholder="e.g. Phone dropped, glass cracked, touch working partially."
          value={problemDescription}
          onChange={(e) => setProblemDescription(e.target.value)}
          className="field py-3"
        />
      </div>

      <div className="space-y-3">
        <div>
          <label htmlFor="bk-image" className="field-label">
            Photo of the device <span className="font-normal text-slate-600">(optional image link)</span>
          </label>
          <div className="flex gap-2">
            <input
              id="bk-image"
              type="url"
              placeholder="Paste image URL"
              value={imageInput}
              onChange={(e) => setImageInput(e.target.value)}
              className="field flex-1 min-w-0"
            />
            <button type="button" onClick={handleAddImage} className="btn-secondary shrink-0 px-4">
              Add image
            </button>
          </div>
        </div>
        {deviceImageUrls.length > 0 && (
          <div className="flex flex-wrap gap-3">
            {deviceImageUrls.map((url, i) => (
              <div key={i} className="relative w-20 h-20 rounded-xl border border-slate-200 overflow-hidden bg-slate-100">
                <img src={url} alt="Uploaded device" className="w-full h-full object-cover" />
                <button
                  type="button"
                  aria-label={`Remove image ${i + 1}`}
                  onClick={() => setDeviceImageUrls(deviceImageUrls.filter((_, idx) => idx !== i))}
                  className="absolute top-0 right-0 flex h-11 w-11 items-start justify-end p-1"
                >
                  <span className="rounded-full bg-black/70 p-1 text-white">
                    <X className="w-4 h-4" />
                  </span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
        <button type="button" onClick={() => setStep(1)} className="btn-secondary">
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <button
          type="button"
          onClick={() => {
            if (!problemDescription.trim()) {
              setError("Please write a short description of the problem.");
              return;
            }
            setError(null);
            setStep(3);
          }}
          className="btn-primary"
        >
          Continue to address
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
