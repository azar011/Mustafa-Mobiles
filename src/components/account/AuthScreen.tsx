import React from "react";
import { Loader2 } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import type { AuthMode } from "./types";

interface AuthScreenProps {
  authMode: AuthMode;
  setAuthMode: (mode: AuthMode) => void;
  authError: string | null;
  setAuthError: (error: string | null) => void;
  authSuccessMsg: string | null;
  handleAuthSubmit: (e: React.FormEvent) => void;
  nameInput: string;
  setNameInput: (value: string) => void;
  phoneInput: string;
  setPhoneInput: (value: string) => void;
  pin: string;
  setPin: (value: string) => void;
  emailInput: string;
  setEmailInput: (value: string) => void;
  loggingIn: boolean;
}

export function AuthScreen({
  authMode,
  setAuthMode,
  authError,
  setAuthError,
  authSuccessMsg,
  handleAuthSubmit,
  nameInput,
  setNameInput,
  phoneInput,
  setPhoneInput,
  pin,
  setPin,
  emailInput,
  setEmailInput,
  loggingIn,
}: AuthScreenProps) {
  const register = authMode === "REGISTER";
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 grid gap-10 lg:grid-cols-2 lg:gap-20 overflow-x-clip">
      <div>
        <PageHeader title={register ? "Create your account" : "Sign in"}>
          Track your repairs, doorstep pickups, itemized quotations and accessory orders in one place.
        </PageHeader>
        <ul className="hidden lg:block mt-10 border-t-2 border-navy-900 divide-y divide-slate-200 text-navy-900 font-semibold">
          <li className="rise py-3" style={{ "--i": 1 } as React.CSSProperties}>Verified doorstep pickup within 20 KM</li>
          <li className="rise py-3" style={{ "--i": 2 } as React.CSSProperties}>Transparent itemized estimates</li>
          <li className="rise py-3" style={{ "--i": 3 } as React.CSSProperties}>Live status notifications</li>
        </ul>
      </div>

      <div className="w-full max-w-md space-y-5">
        <div className="grid grid-cols-2 rounded-full bg-slate-100 p-1">
          {([["SIGNIN", "Sign in"], ["REGISTER", "Create account"]] as const).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              aria-pressed={authMode === mode}
              onClick={() => {
                setAuthMode(mode);
                setAuthError(null);
              }}
              className={`min-h-11 rounded-full text-sm font-semibold transition-colors ${
                authMode === mode ? "bg-navy-900 text-white" : "text-navy-700 hover:text-navy-900"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {authError && (
          <p role="alert" className="rise rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {authError}
          </p>
        )}
        {authSuccessMsg && (
          <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            {authSuccessMsg}
          </p>
        )}

        <form key={authMode} onSubmit={handleAuthSubmit} className="step-in space-y-4">
          {register && (
            <div>
              <label htmlFor="account-name" className="field-label">Your full name *</label>
              <input
                id="account-name"
                type="text"
                required
                autoComplete="name"
                placeholder="Enter Your Name"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="field"
              />
            </div>
          )}

          <div>
            <label htmlFor="account-phone" className="field-label">Mobile number *</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base text-slate-600">+91</span>
              <input
                id="account-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                required
                placeholder="10 digits"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, "").slice(0, 10))}
                className="field pl-14 tabular"
              />
            </div>
          </div>

          <div>
            <label htmlFor="account-pin" className="field-label">{register ? "Create a PIN *" : "Your PIN *"}</label>
            <input
              id="account-pin"
              type="password"
              inputMode="numeric"
              autoComplete={register ? "new-password" : "current-password"}
              required
              minLength={4}
              maxLength={6}
              placeholder="4 to 6 digits"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="field tracking-[0.3em]"
            />
          </div>

          {register && (
            <div>
              <label htmlFor="account-email" className="field-label">
                Email address <span className="font-normal text-slate-600">(optional)</span>
              </label>
              <input
                id="account-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="field"
              />
            </div>
          )}

          <button type="submit" disabled={loggingIn} className="btn-primary w-full">
            {loggingIn && <Loader2 className="w-4 h-4 animate-spin" />}
            {loggingIn ? "Connecting..." : register ? "Create my account" : "Sign in with mobile"}
          </button>
        </form>
      </div>
    </div>
  );
}
