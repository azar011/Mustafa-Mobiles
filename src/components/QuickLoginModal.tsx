"use client";

import React, { useState, useEffect } from "react";
import { X, Phone, User, ShieldCheck, Loader2, ShoppingBag, ArrowRight, Mail } from "lucide-react";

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

  return (
    <div
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-xs p-0 sm:p-4"
      onClick={() => {
        if (!loading) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Customer Sign In or Sign Up"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border-0 sm:border sm:border-slate-200 overflow-hidden animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
      >
        {/* Mobile drag indicator */}
        <div className="sm:hidden bg-[#101828] pt-2.5 pb-0.5 flex justify-center">
          <span className="w-11 h-1 rounded-full bg-slate-600" />
        </div>

        {/* Header */}
        <div className="px-5 py-4 bg-[#101828] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#155EEF] text-white flex items-center justify-center shrink-0 shadow-md">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-sm sm:text-base text-white">
                {mode === "SIGNIN" ? "Sign In to Continue" : "Create New Account"}
              </h3>
              <p className="text-[11px] text-slate-300">
                Mustafa Mobiles • Customer Account
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white flex items-center justify-center transition-colors"
            aria-label="Close sign in"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-4 bg-white pb-[max(1.25rem,env(safe-area-inset-bottom))]"
        >
          {/* Sign In vs Sign Up Switcher */}
          <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode("SIGNIN");
                setError(null);
              }}
              className={`py-2 rounded-lg transition-all ${
                mode === "SIGNIN"
                  ? "bg-white text-[#155EEF] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("SIGNUP");
                setError(null);
              }}
              className={`py-2 rounded-lg transition-all ${
                mode === "SIGNUP"
                  ? "bg-white text-[#155EEF] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Sign Up (New)
            </button>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">{subtitle}</p>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 space-y-1">
              <p>{error}</p>
              {mode === "SIGNIN" && error.toLowerCase().includes("sign up") && (
                <button
                  type="button"
                  onClick={() => {
                    setMode("SIGNUP");
                    setError(null);
                  }}
                  className="text-[#155EEF] font-bold underline"
                >
                  Switch to Sign Up →
                </button>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#344054]">
              Full Name {mode === "SIGNUP" ? "*" : <span className="font-normal text-slate-400">(optional on Sign In)</span>}
            </label>
            <div className="flex items-center rounded-xl border border-slate-300 focus-within:ring-2 focus-within:ring-[#155EEF] bg-white overflow-hidden">
              <span className="pl-3 text-slate-400 shrink-0">
                <User className="w-4 h-4" />
              </span>
              <input
                type="text"
                required={mode === "SIGNUP"}
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2.5 text-base sm:text-sm text-[#101828] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#344054]">
              Mobile Number (10 Digits) *
            </label>
            <div className="flex items-center rounded-xl border border-slate-300 focus-within:ring-2 focus-within:ring-[#155EEF] bg-white overflow-hidden">
              <span className="px-3 py-2.5 bg-slate-50 border-r border-slate-200 text-xs font-mono font-bold text-slate-600 shrink-0 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-[#155EEF]" />
                +91
              </span>
              <input
                type="tel"
                inputMode="numeric"
                required
                maxLength={10}
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                className="w-full px-3 py-2.5 text-base sm:text-sm font-mono font-bold text-[#101828] focus:outline-none"
              />
            </div>
          </div>

          {mode === "SIGNUP" && (
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#344054]">
                Email Address <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <div className="flex items-center rounded-xl border border-slate-300 focus-within:ring-2 focus-within:ring-[#155EEF] bg-white overflow-hidden">
                <span className="pl-3 text-slate-400 shrink-0">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2.5 text-base sm:text-sm text-[#101828] focus:outline-none"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-sm shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{mode === "SIGNIN" ? "Signing In..." : "Creating Account..."}</span>
              </>
            ) : (
              <>
                <span>{mode === "SIGNIN" ? "Sign In & Continue" : "Sign Up & Continue"}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              {mode === "SIGNUP"
                ? "If name & number already exist, you'll be signed in automatically"
                : "New to Mustafa Mobiles? Switch to Sign Up above"}
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
