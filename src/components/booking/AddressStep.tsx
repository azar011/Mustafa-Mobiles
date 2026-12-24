import Link from "next/link";
import { MapPin, ArrowRight, ArrowLeft, Navigation, Loader2 } from "lucide-react";
import type { BookingCustomer, BookingStep } from "./types";

interface AddressStepProps {
  customer: BookingCustomer | null;
  customerName: string;
  setCustomerName: (value: string) => void;
  customerPhone: string;
  setCustomerPhone: (value: string) => void;
  doorNo: string;
  setDoorNo: (value: string) => void;
  street: string;
  setStreet: (value: string) => void;
  area: string;
  setArea: (value: string) => void;
  city: string;
  setCity: (value: string) => void;
  pincode: string;
  setPincode: (value: string) => void;
  landmark: string;
  setLandmark: (value: string) => void;
  setLatitude: (value: number) => void;
  setLongitude: (value: number) => void;
  handleGetLocation: () => void;
  isLocating: boolean;
  handleProceedToDistance: () => void;
  validatingDistance: boolean;
  setStep: (step: BookingStep) => void;
}

export function AddressStep({
  customer,
  customerName,
  setCustomerName,
  customerPhone,
  setCustomerPhone,
  doorNo,
  setDoorNo,
  street,
  setStreet,
  area,
  setArea,
  city,
  setCity,
  pincode,
  setPincode,
  landmark,
  setLandmark,
  setLatitude,
  setLongitude,
  handleGetLocation,
  isLocating,
  handleProceedToDistance,
  validatingDistance,
  setStep,
}: AddressStepProps) {
  return (
    <div className="step-in space-y-7">
      <div>
        <h2 className="section-title">Where do we collect it?</h2>
        <p className="mt-1 text-slate-600">We calculate actual driving distance from our shop.</p>
      </div>

      {customer ? (
        <p className="text-sm text-navy-700">
          Signed in as <span className="font-semibold text-navy-900">{customer.name} ({customer.phone})</span>. This booking will be linked to your account.{" "}
          <Link href="/account" className="inline-flex min-h-11 items-center font-semibold text-primary-700 underline">
            View account
          </Link>
        </p>
      ) : (
        <p className="text-sm text-navy-700">
          Have an account? Sign in to auto-fill saved addresses.{" "}
          <Link href="/account" className="inline-flex min-h-11 items-center font-semibold text-primary-700 underline">
            Sign in or register
          </Link>
        </p>
      )}

      {customer?.addresses && customer.addresses.length > 0 && (
        <fieldset>
          <legend className="field-label">Saved addresses</legend>
          <div className="flex flex-wrap gap-2">
            {customer.addresses.map((addr) => (
              <button
                key={addr.id}
                type="button"
                onClick={() => {
                  setDoorNo(addr.doorNo || "");
                  setStreet(addr.street || "");
                  setArea(addr.area || "");
                  setCity(addr.city || "Tiruchirappalli");
                  setPincode(addr.pincode || "620020");
                  setLandmark(addr.landmark || "");
                  if (addr.latitude && addr.longitude) {
                    setLatitude(addr.latitude);
                    setLongitude(addr.longitude);
                  }
                }}
                className="min-h-11 inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-navy-900 hover:border-primary transition-colors"
              >
                <MapPin className="w-4 h-4 text-primary" />
                {addr.label || "Saved"} ({addr.area || addr.city})
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div>
        <button type="button" onClick={handleGetLocation} disabled={isLocating} className="btn-secondary w-full sm:w-auto">
          {isLocating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
          {isLocating ? "Locating..." : "Use current GPS"}
        </button>
        <p className="mt-1.5 text-sm text-slate-600">Optional. Gives a more precise distance for the 20 KM check.</p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="bk-name" className="field-label">Your name *</label>
          <input
            id="bk-name"
            type="text"
            required
            autoComplete="name"
            placeholder="Enter Your Name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="field"
          />
        </div>

        <div>
          <label htmlFor="bk-phone" className="field-label">Mobile number *</label>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base text-slate-600">+91</span>
            <input
              id="bk-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              required
              placeholder="10 digits"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
              className="field pl-14 tabular"
            />
          </div>
          <p className="mt-1.5 text-sm text-slate-600">Our technician will call you before arrival.</p>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="bk-door" className="field-label">Door number / house / apartment *</label>
          <input
            id="bk-door"
            type="text"
            required
            autoComplete="address-line1"
            placeholder="e.g. Door No. 12, Floor 2, Rose Apartments"
            value={doorNo}
            onChange={(e) => setDoorNo(e.target.value)}
            className="field"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="bk-street" className="field-label">Street <span className="font-normal text-slate-600">(optional)</span></label>
          <input
            id="bk-street"
            type="text"
            autoComplete="address-line2"
            placeholder="Street name"
            value={street}
            onChange={(e) => setStreet(e.target.value)}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="bk-area" className="field-label">Area / locality *</label>
          <input
            id="bk-area"
            type="text"
            required
            placeholder="e.g. Subramaniyapuram, K.K. Nagar"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="bk-city" className="field-label">City *</label>
          <input
            id="bk-city"
            type="text"
            required
            autoComplete="address-level2"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="bk-pincode" className="field-label">Pincode *</label>
          <input
            id="bk-pincode"
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            placeholder="e.g. 620020"
            value={pincode}
            onChange={(e) => setPincode(e.target.value)}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="bk-landmark" className="field-label">Landmark <span className="font-normal text-slate-600">(optional)</span></label>
          <input
            id="bk-landmark"
            type="text"
            placeholder="e.g. Opposite bus stand"
            value={landmark}
            onChange={(e) => setLandmark(e.target.value)}
            className="field"
          />
        </div>
      </div>

      <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
        <button type="button" onClick={() => setStep(2)} className="btn-secondary">
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <button type="button" onClick={handleProceedToDistance} disabled={validatingDistance} className="btn-primary">
          {validatingDistance ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Checking 20 KM availability...
            </>
          ) : (
            <>
              Check service availability
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
