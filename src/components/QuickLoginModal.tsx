"use client";

import React, { useState, useEffect } from "react";
import { X, Loader2 } from "lucide-react";

interface QuickLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => Promise<void> | void;
  subtitle?: string;
}

export function QuickLoginModal({
  isOpen,
  onClose,
  onSuccess,
  subtitle = "Sign in or create an account with your name & mobile number to continue shopping.",
}: QuickLoginModalProps) {
  const [mode, setMode] = useState<"SIGNIN" | "SIGNUP">("SIGNIN");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = phone.replace(/\D/g, "").slice(-10);
    if (cleaned.length !== 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (mode === "SIGNUP" && !name.trim()) {
      setError("Please enter your full name to sign up.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/customer/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          phone: cleaned,
          pin,
          name: name.trim() || undefined,
          email: mode === "SIGNUP" && email.trim() ? email.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Authentication failed. Please try again.");
      }
      window.dispatchEvent(new Event("mm-auth-changed"));
      await onSuccess();
    } catch (err: any) {
      setError(err.message || "Failed to authenticate.");
    } finally {
      setLoading(false);
    }
  };

  const signup = mode === "SIGNUP";

  return (
    <div
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-slate-950/65 p-0 sm:p-4"
      onClick={() => {
        if (!loading) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-title"
        onClick={(e) => e.stopPropagation()}
        className="rise w-full sm:max-w-md max-h-[92dvh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl"
      >
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="quick-title" className="text-2xl font-extrabold text-navy-900">
                {signup ? "Create your account" : "Sign in to continue"}
              </h2>
              <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
              aria-label="Close sign in"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 rounded-full bg-slate-100 p-1">
            {([["SIGNIN", "Sign in"], ["SIGNUP", "Sign up"]] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                onClick={() => {
                  setMode(value);
                  setError(null);
                }}
                className={`min-h-11 rounded-full text-sm font-semibold transition-colors ${
                  mode === value ? "bg-navy-900 text-white" : "text-navy-700 hover:text-navy-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {error && (
            <div role="alert" className="rise rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              <p>{error}</p>
              {mode === "SIGNIN" && error.toLowerCase().includes("create an account") && (
                <button
                  type="button"
                  onClick={() => {
                    setMode("SIGNUP");
                    setError(null);
                  }}
                  className="min-h-11 font-semibold text-primary-700 underline"
                >
                  Switch to sign up
                </button>
              )}
            </div>
          )}

          {signup && (
            <div>
              <label htmlFor="quick-name" className="field-label">Full name *</label>
              <input
                id="quick-name"
                type="text"
                required
                autoComplete="name"
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="field"
              />
            </div>
          )}

          <div>
            <label htmlFor="quick-phone" className="field-label">Mobile number (10 digits) *</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base text-slate-600">+91</span>
              <input
                id="quick-phone"
                type="tel"
                inputMode="numeric"
                required
                maxLength={10}
                placeholder="10 digits"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                className="field pl-14 tabular"
              />
            </div>
          </div>

          <div>
            <label htmlFor="quick-pin" className="field-label">{signup ? "Create a PIN *" : "Your PIN *"}</label>
            <input
              id="quick-pin"
              type="password"
              inputMode="numeric"
              autoComplete={signup ? "new-password" : "current-password"}
              required
              minLength={4}
              maxLength={6}
              placeholder="4 to 6 digits"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="field tracking-[0.3em]"
            />
          </div>

          {signup && (
            <div>
              <label htmlFor="quick-email" className="field-label">
                Email address <span className="font-normal text-slate-600">(optional)</span>
              </label>
              <input
                id="quick-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field"
              />
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading
              ? signup ? "Creating account..." : "Signing in..."
              : signup ? "Sign up and continue" : "Sign in and continue"}
          </button>

          <p className="text-center text-sm text-slate-600">
            {signup ? "Your PIN keeps your orders private" : "Forgot your PIN? Message the shop on WhatsApp"}
          </p>
        </form>
      </div>
    </div>
  );
}
