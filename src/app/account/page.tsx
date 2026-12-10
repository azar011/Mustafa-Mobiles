"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { formatINR, formatDate } from "@/lib/utils";
import { DEFAULT_WHATSAPP_NUMBER, buildWhatsAppSupportUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import {
  User,
  Phone,
  Mail,
  Wrench,
  ShoppingBag,
  Clock,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  LogOut,
  MapPin,
  Loader2,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Smartphone,
  Truck,
  AlertCircle,
  FileText,
  Edit2,
  Save,
  X,
  Check,
  Bell,
} from "lucide-react";

export default function AccountPage() {
  const [customer, setCustomer] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Authentication mode: 'SIGNIN' | 'REGISTER'
  const [authMode, setAuthMode] = useState<"SIGNIN" | "REGISTER">("SIGNIN");

  // Form states
  const [phoneInput, setPhoneInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccessMsg, setAuthSuccessMsg] = useState<string | null>(null);

  // Google Modal state for custom Google login
  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);
  const [googleEmailInput, setGoogleEmailInput] = useState("");
  const [googleNameInput, setGoogleNameInput] = useState("");
  const [signingWithGoogle, setSigningWithGoogle] = useState(false);

  // Active dashboard tab: 'BOOKINGS' | 'ORDERS' | 'MESSAGES' | 'ADDRESSES' | 'PROFILE'
  const [activeTab, setActiveTab] = useState<"BOOKINGS" | "ORDERS" | "MESSAGES" | "ADDRESSES" | "PROFILE">("BOOKINGS");

  // WhatsApp Support & Notification state
  const [whatsappNumber, setWhatsappNumber] = useState(DEFAULT_WHATSAPP_NUMBER);
  const [waSelectedRef, setWaSelectedRef] = useState("GENERAL");
  const [waQuestion, setWaQuestion] = useState("");
  const [notifications, setNotifications] = useState<any[]>([]);

  // Profile edit state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Order cancellation modal state
  const [cancelOrderTarget, setCancelOrderTarget] = useState<any>(null);
  const [cancelOrderReason, setCancelOrderReason] = useState("Changed my mind / ordered by mistake");
  const [cancelOrderUpi, setCancelOrderUpi] = useState("");
  const [cancellingOrder, setCancellingOrder] = useState(false);

  const fetchNotifications = async () => {
    if (!customer?.id) return;
    try {
      const res = await fetch(`/api/notifications?customerId=${customer.id}`);
      const data = await res.json();
      if (data.success) {
        setNotifications(data.notifications || []);
      }
    } catch {}
  };

  const fetchCustomer = (silent = false) => {
    if (!silent) setLoading(true);
    fetch("/api/auth/customer/me")
      .then((res) => res.json())
      .then((data) => {
        setCustomer(data.customer || null);
        if (data.customer) {
          setEditName(data.customer.name || "");
          setEditEmail(data.customer.email || "");
          setEditPhone(data.customer.phone || "");
        }
      })
      .catch(() => {
        if (!silent) setCustomer(null);
      })
      .finally(() => {
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => {
    fetchCustomer();
    fetch("/api/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data?.settings?.whatsappNumber) {
          setWhatsappNumber(data.settings.whatsappNumber);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!customer?.id) return;
    fetchNotifications();

    const refreshAll = () => {
      fetchCustomer(true);
      fetchNotifications();
    };
    const interval = setInterval(refreshAll, 12000);
    window.addEventListener("focus", refreshAll);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", refreshAll);
    };
  }, [customer?.id]);

  // Standard Phone Login / Register Handler
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phoneInput.replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      setAuthError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (authMode === "REGISTER" && !nameInput.trim()) {
      setAuthError("Please enter your full name to register an account.");
      return;
    }

    setLoggingIn(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/auth/customer/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: authMode === "SIGNIN" ? "SIGNIN" : "SIGNUP",
          phone: cleanPhone,
          name: nameInput.trim() || undefined,
          email: emailInput.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Authentication failed.");
      }
      setAuthSuccessMsg("Signed in successfully!");
      window.dispatchEvent(new Event("mm-auth-changed"));
      fetchCustomer();
    } catch (err: any) {
      setAuthError(err.message || "Failed to sign in. Please try again.");
    } finally {
      setLoggingIn(false);
    }
  };

  // Google OAuth / Google Account Sign-In
  const handleGoogleSignIn = async (email: string, name: string) => {
    setSigningWithGoogle(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/auth/customer/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          name: name.trim(),
          phone: phoneInput ? phoneInput.replace(/\D/g, "") : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Google authentication failed.");
      }
      setIsGoogleModalOpen(false);
      setAuthSuccessMsg("Signed in with Google successfully! ✓");
      window.dispatchEvent(new Event("mm-auth-changed"));
      fetchCustomer();
    } catch (err: any) {
      setAuthError(err.message || "Failed to sign in with Google.");
    } finally {
      setSigningWithGoogle(false);
    }
  };

  // Save profile updates
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/customer/update", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          email: editEmail,
          phone: editPhone,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update profile.");
      }
      setIsEditingProfile(false);
      fetchCustomer();
    } catch (err: any) {
      alert(err.message || "Failed to save profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/customer/logout", { method: "POST" });
    setCustomer(null);
    window.dispatchEvent(new Event("mm-auth-changed"));
  };

  const openCancelOrderModal = (order: any) => {
    const pmt = (order.payments || []).find((p: any) => p.status === "SUCCESS");
    const defaultUpi =
      pmt?.customerUpiId || (customer?.phone ? `${customer.phone.replace(/\D/g, "")}@upi` : "");
    setCancelOrderTarget(order);
    setCancelOrderReason("Changed my mind / ordered by mistake");
    setCancelOrderUpi(defaultUpi);
  };

  const handleConfirmCancelOrder = async () => {
    if (!cancelOrderTarget) return;
    setCancellingOrder(true);
    try {
      const res = await fetch(`/api/orders/${cancelOrderTarget.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: cancelOrderReason,
          phone: customer?.phone,
          customerUpiId: cancelOrderUpi.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to cancel order.");
      }
      setCancelOrderTarget(null);
      fetchCustomer(true);
      fetchNotifications();
    } catch (err: any) {
      alert(err.message || "Could not cancel order.");
    } finally {
      setCancellingOrder(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center space-y-3">
        <Loader2 className="w-10 h-10 animate-spin text-[#155EEF] mx-auto" />
        <p className="text-xs text-[#667085] font-semibold">Loading Customer Portal...</p>
      </div>
    );
  }

  // ==========================================
  // UN-AUTHENTICATED: MODERN GOOGLE & MOBILE SIGN IN
  // ==========================================
  if (!customer) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center py-6 sm:py-12 px-3 sm:px-6 lg:px-8 bg-slate-50/50">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white rounded-3xl border border-slate-200/90 shadow-xl overflow-hidden">
          
          {/* Left Hero / Brand Column (Desktop) */}
          <div className="lg:col-span-5 bg-gradient-to-br from-[#101828] via-[#101828] to-[#155EEF] p-5 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden">
            <div className="absolute -bottom-10 -right-10 w-48 h-48 bg-white/5 rounded-full blur-2xl pointer-events-none"></div>
            
            <div className="space-y-4 relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white text-xs font-bold border border-white/10">
                <Sparkles className="w-3.5 h-3.5 text-[#F79009]" />
                <span>Customer Hub</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-snug">
                One Account for All Repairs & Orders.
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Track your smartphone repairs, doorstep technician pickups, itemized quotations, and mobile accessories orders in one place.
              </p>
            </div>

            <div className="space-y-3 pt-8 border-t border-white/10 text-xs text-slate-200 relative z-10">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#12B76A]" />
                <span>Verified Doorstep Pickup within 20 KM</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#12B76A]" />
                <span>Transparent Itemized Estimates</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Truck className="w-4 h-4 text-[#12B76A]" />
                <span>Live Status Notifications</span>
              </div>
            </div>
          </div>

          {/* Right Column: Google & Mobile Authentication Forms */}
          <div className="lg:col-span-7 p-6 sm:p-10 space-y-6">
            <div>
              <h1 className="text-2xl font-black text-[#101828]">
                {authMode === "SIGNIN" ? "Welcome Back" : "Create Customer Account"}
              </h1>
              <p className="text-xs text-[#667085] mt-1">
                {authMode === "SIGNIN"
                  ? "Sign in to access your repair bookings and product orders."
                  : "Register with Google or mobile number to track all device services."}
              </p>
            </div>

            {/* PROMINENT GOOGLE ONE-CLICK SIGN IN BUTTON */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setIsGoogleModalOpen(true)}
                className="w-full py-3 px-4 rounded-xl border border-slate-300 hover:border-slate-400 bg-white hover:bg-slate-50 text-[#101828] font-bold text-sm shadow-xs transition-all flex items-center justify-center gap-3 active:scale-[0.99] group"
              >
                {/* Official Multi-colored Google "G" SVG */}
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.03 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="relative flex items-center justify-center">
                <div className="border-t border-slate-200 w-full"></div>
                <span className="bg-white px-3 text-[11px] font-bold text-[#667085] uppercase tracking-wider relative shrink-0">
                  Or with Mobile Number
                </span>
              </div>
            </div>

            {/* TAB TOGGLE: SIGN IN VS CREATE ACCOUNT */}
            <div className="flex p-1 bg-slate-100 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("SIGNIN");
                  setAuthError(null);
                }}
                className={`flex-1 py-2 rounded-lg transition-all ${
                  authMode === "SIGNIN"
                    ? "bg-white text-[#155EEF] shadow-xs"
                    : "text-[#667085] hover:text-[#101828]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("REGISTER");
                  setAuthError(null);
                }}
                className={`flex-1 py-2 rounded-lg transition-all ${
                  authMode === "REGISTER"
                    ? "bg-white text-[#155EEF] shadow-xs"
                    : "text-[#667085] hover:text-[#101828]"
                }`}
              >
                Create Account (Register)
              </button>
            </div>

            {/* ALERTS */}
            {authError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}
            {authSuccessMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{authSuccessMsg}</span>
              </div>
            )}

            {/* AUTH FORM */}
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1.5">
                  Your Full Name {authMode === "REGISTER" ? "*" : <span className="font-normal text-slate-400">(optional on Sign In)</span>}
                </label>
                <input
                  type="text"
                  required={authMode === "REGISTER"}
                  placeholder="e.g. Azarudeen"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-sm text-[#101828]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1.5">
                  Mobile Number *
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400">
                    +91
                  </span>
                  <input
                    type="tel"
                    maxLength={10}
                    required
                    placeholder="9826012345"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    className="w-full pl-12 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-sm font-mono text-[#101828]"
                  />
                </div>
              </div>

              {authMode === "REGISTER" && (
                <div>
                  <label className="block text-xs font-bold text-[#344054] mb-1.5">
                    Email Address (Optional)
                  </label>
                  <input
                    type="email"
                    placeholder="e.g. azarudeen@gmail.com"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-sm text-[#101828]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full py-3 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] active:bg-[#00359E] text-white font-bold text-sm shadow-sm transition-all active:scale-[0.99] disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loggingIn ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <span>
                    {authMode === "SIGNIN" ? "Sign In with Mobile" : "Create My Account"}
                  </span>
                )}
              </button>
            </form>

            {/* Quick Demo Customer Sign-In Shortcut */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-[#667085]">
              <span>Need quick access?</span>
              <button
                type="button"
                onClick={() => handleGoogleSignIn("azarudeen.mustafa@gmail.com", "Azarudeen (Customer)")}
                className="text-[#155EEF] font-bold hover:underline"
              >
                1-Tap Customer Demo Login
              </button>
            </div>
          </div>
        </div>

        {/* GOOGLE SIGN IN MODAL */}
        {isGoogleModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-5 animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.03 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                    />
                  </svg>
                  <h3 className="font-black text-sm text-[#101828]">Sign in with Google</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsGoogleModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <p className="text-xs text-[#667085]">
                  Select an account or enter your Google email to register or log into Mustafa Mobile:
                </p>

                {/* Quick Account Selectors */}
                <div
                  onClick={() => handleGoogleSignIn("azarudeen.mustafa@gmail.com", "Azarudeen (Google)")}
                  className="p-3 rounded-2xl border border-slate-200 hover:border-[#155EEF] hover:bg-blue-50/50 cursor-pointer transition-all flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#155EEF] text-white flex items-center justify-center font-bold text-xs">
                      A
                    </div>
                    <div>
                      <p className="font-bold text-xs text-[#101828]">Azarudeen</p>
                      <p className="text-[11px] text-[#667085]">azarudeen.mustafa@gmail.com</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-[#155EEF] bg-[#eff4ff] px-2 py-0.5 rounded-md">
                    1-Tap
                  </span>
                </div>

                <div className="pt-2 space-y-2">
                  <label className="block text-xs font-bold text-[#344054]">
                    Or Enter Any Google Email:
                  </label>
                  <input
                    type="email"
                    placeholder="yourname@gmail.com"
                    value={googleEmailInput}
                    onChange={(e) => setGoogleEmailInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#155EEF]"
                  />
                  <input
                    type="text"
                    placeholder="Your Name (Optional)"
                    value={googleNameInput}
                    onChange={(e) => setGoogleNameInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#155EEF]"
                  />
                  <button
                    type="button"
                    disabled={signingWithGoogle || !googleEmailInput.trim()}
                    onClick={() => handleGoogleSignIn(googleEmailInput, googleNameInput)}
                    className="w-full py-2.5 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs shadow-xs disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    {signingWithGoogle ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                    <span>Continue with this Google Email</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // AUTHENTICATED: MODERN CUSTOMER PORTAL
  // ==========================================
  const serviceBookings = customer.serviceBookings || [];
  const productOrders = customer.productOrders || [];
  const addresses = customer.addresses || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* 1. HERO CUSTOMER PROFILE HEADER */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="w-16 sm:w-20 h-16 sm:h-20 rounded-2xl bg-gradient-to-tr from-[#101828] to-[#155EEF] text-white flex items-center justify-center font-black text-2xl sm:text-3xl shadow-md shrink-0">
            {customer.name?.charAt(0)?.toUpperCase() || "M"}
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-black text-[#101828]">
                {customer.name}
              </h1>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Verified Customer</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs text-[#667085]">
              <span className="flex items-center gap-1 font-mono font-medium text-[#101828]">
                <Phone className="w-3.5 h-3.5 text-[#155EEF]" />
                +91 {customer.phone}
              </span>
              {customer.email && (
                <span className="flex items-center gap-1 text-[#344054]">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {customer.email}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <Link
            href="/book-service"
            className="px-4 py-2.5 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs shadow-xs flex items-center gap-1.5 transition-all"
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Book Repair</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-red-600 hover:bg-red-50 text-xs font-bold transition-all flex items-center gap-1.5"
            title="Sign Out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* 2. STATS OVERVIEW CARDS (4-Columns) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div
          onClick={() => setActiveTab("BOOKINGS")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            activeTab === "BOOKINGS"
              ? "bg-[#eff4ff] border-[#155EEF] ring-2 ring-[#155EEF]/20"
              : "bg-white border-slate-200 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#667085]">Service Repairs</span>
            <div className="w-8 h-8 rounded-xl bg-blue-100 text-[#155EEF] flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#101828] mt-2">{serviceBookings.length}</p>
          <p className="text-[11px] text-[#155EEF] font-semibold mt-0.5">View Bookings →</p>
        </div>

        <div
          onClick={() => setActiveTab("ORDERS")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            activeTab === "ORDERS"
              ? "bg-[#eff4ff] border-[#155EEF] ring-2 ring-[#155EEF]/20"
              : "bg-white border-slate-200 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#667085]">Product Orders</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-[#12B76A] flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#101828] mt-2">{productOrders.length}</p>
          <p className="text-[11px] text-[#12B76A] font-semibold mt-0.5">View Orders →</p>
        </div>

        <div
          onClick={() => setActiveTab("ADDRESSES")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            activeTab === "ADDRESSES"
              ? "bg-[#eff4ff] border-[#155EEF] ring-2 ring-[#155EEF]/20"
              : "bg-white border-slate-200 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#667085]">Saved Addresses</span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-[#F79009] flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#101828] mt-2">{addresses.length}</p>
          <p className="text-[11px] text-[#F79009] font-semibold mt-0.5">Manage Locations →</p>
        </div>

        <div
          onClick={() => setActiveTab("PROFILE")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            activeTab === "PROFILE"
              ? "bg-[#eff4ff] border-[#155EEF] ring-2 ring-[#155EEF]/20"
              : "bg-white border-slate-200 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#667085]">Coverage Area</span>
            <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-black text-[#101828] mt-2">20 KM Hub</p>
          <p className="text-[11px] text-purple-700 font-semibold mt-0.5">Trichy Doorstep →</p>
        </div>
      </div>

      {/* 3. MODERN TAB NAVIGATION BAR */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200/90 shadow-xs flex items-center gap-1.5 overflow-x-auto text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab("BOOKINGS")}
          className={`px-4 py-2.5 rounded-xl whitespace-nowrap transition-all flex items-center gap-2 ${
            activeTab === "BOOKINGS"
              ? "bg-[#155EEF] text-white shadow-xs"
              : "text-[#344054] hover:bg-slate-50"
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span>My Service Repairs ({serviceBookings.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("ORDERS")}
          className={`px-4 py-2.5 rounded-xl whitespace-nowrap transition-all flex items-center gap-2 ${
            activeTab === "ORDERS"
              ? "bg-[#155EEF] text-white shadow-xs"
              : "text-[#344054] hover:bg-slate-50"
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Product Orders ({productOrders.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("MESSAGES")}
          className={`px-4 py-2.5 rounded-xl whitespace-nowrap transition-all flex items-center gap-2 relative ${
            activeTab === "MESSAGES"
              ? "bg-emerald-600 text-white shadow-xs"
              : "text-[#344054] hover:bg-emerald-50 hover:text-emerald-700"
          }`}
        >
          <WhatsAppIcon className="w-4 h-4" />
          <span>WhatsApp Support</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("ADDRESSES")}
          className={`px-4 py-2.5 rounded-xl whitespace-nowrap transition-all flex items-center gap-2 ${
            activeTab === "ADDRESSES"
              ? "bg-[#155EEF] text-white shadow-xs"
              : "text-[#344054] hover:bg-slate-50"
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>Saved Addresses ({addresses.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("PROFILE")}
          className={`px-4 py-2.5 rounded-xl whitespace-nowrap transition-all flex items-center gap-2 ${
            activeTab === "PROFILE"
              ? "bg-[#155EEF] text-white shadow-xs"
              : "text-[#344054] hover:bg-slate-50"
          }`}
        >
          <User className="w-4 h-4" />
          <span>Profile Details</span>
        </button>
      </div>

      {/* 4. TAB CONTENTS */}
      <div className="space-y-6">
        
        {/* TAB 1: SERVICE BOOKINGS */}
        {activeTab === "BOOKINGS" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-[#101828]">My Mobile Service Requests</h3>
                <p className="text-xs text-[#667085]">
                  Track progress, view inspection notes, approve quotations, and schedule doorstep delivery.
                </p>
              </div>
              <Link
                href="/book-service"
                className="px-4 py-2 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs flex items-center gap-1.5 shadow-xs"
              >
                <span>+ Book Service</span>
              </Link>
            </div>

            {serviceBookings.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200/90 p-12 text-center space-y-3">
                <Wrench className="w-10 h-10 text-slate-300 mx-auto" />
                <h4 className="font-bold text-sm text-[#101828]">No Service Bookings Yet</h4>
                <p className="text-xs text-[#667085] max-w-sm mx-auto">
                  Broken display, battery drain, or water damage? Book a doorstep technician collection within 20 KM.
                </p>
                <Link
                  href="/book-service"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#155EEF] text-white font-bold text-xs shadow-xs"
                >
                  <span>Book Repair Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {serviceBookings.map((b: any) => {
                  const isCancelled = b.status === "CANCELLED";
                  return (
                    <div
                      key={b.id}
                      className={`p-5 rounded-3xl border bg-white shadow-xs space-y-3 transition-all ${
                        isCancelled ? "border-red-200 bg-red-50/20" : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-mono font-bold text-xs text-[#101828]">
                            {b.bookingNumber}
                          </span>
                          <p className="text-[11px] text-[#667085] mt-0.5">
                            Created {formatDate(b.createdAt)}
                          </p>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wide border ${
                            isCancelled
                              ? "bg-red-50 text-red-700 border-red-200"
                              : b.status === "PICKUP_REQUESTED"
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : b.status === "PICKUP_ASSIGNED"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-[#eff4ff] text-[#155EEF] border-[#d1e0ff]"
                          }`}
                        >
                          {isCancelled
                            ? "PICKUP REJECTED"
                            : b.status === "PICKUP_REQUESTED"
                            ? "AWAITING ADMIN CALL"
                            : b.status === "PICKUP_ASSIGNED"
                            ? "PICKUP ACCEPTED ✓"
                            : b.status.replace(/_/g, " ")}
                        </span>
                      </div>

                      {b.status === "PICKUP_REQUESTED" && (
                        <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200 text-[11px] text-amber-950 font-medium flex items-start gap-2">
                          <Phone className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                          <span>
                            Admin received your pickup request and will call <strong>+91 {customer.phone}</strong> shortly to confirm and accept or reject the pickup.
                          </span>
                        </div>
                      )}

                      {b.status === "PICKUP_ASSIGNED" && (
                        <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-[11px] text-emerald-950 font-medium flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>
                            Pickup accepted by Mustafa Mobiles! Our team is scheduled to collect your device.{!b.pickupFeePaid ? ` Pickup fee (${formatINR(b.pickupFee)}) can be paid online in Track or at doorstep.` : ""}
                          </span>
                        </div>
                      )}

                      {isCancelled && (
                        <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-[11px] text-red-900 space-y-0.5">
                          <span className="font-bold text-red-800 uppercase text-[10px] tracking-wider block">
                            Admin Decision / Reason:
                          </span>
                          <p className="font-medium">
                            {b.statusHistory?.find((h: any) => h.status === "CANCELLED")?.comment ||
                              b.inspectionNotes ||
                              "Pickup request was rejected by admin."}
                          </p>
                        </div>
                      )}

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <p className="font-bold text-[#101828]">
                            {b.brand} {b.model}
                          </p>
                          <span className="text-[#155EEF] font-semibold">{b.distanceKm} KM</span>
                        </div>
                        <p className="text-[#667085]">
                          <span className="font-semibold text-slate-700">{b.serviceCategory?.name || b.problemCategory}</span>
                          {b.problemDescription && ` — ${b.problemDescription}`}
                        </p>
                      </div>

                      {/* Quotation preview if prepared */}
                      {b.quotation && (
                        <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-100 flex items-center justify-between text-xs">
                          <div>
                            <span className="text-[10px] text-blue-700 font-bold uppercase tracking-wider block">
                              Repair Estimate:
                            </span>
                            <span className="font-mono font-bold text-sm text-[#101828]">
                              {formatINR(b.quotation.totalAmount)}
                            </span>
                          </div>
                          <span className="text-[11px] font-semibold text-blue-800">
                            {b.quotation.isApproved ? "Approved by You ✓" : "Review Pending"}
                          </span>
                        </div>
                      )}

                      <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        {isCancelled && b.pickupFeePaid ? (
                          (() => {
                            const pickupPayment = (b.payments || []).find(
                              (p: any) => p.paymentType === "PICKUP_FEE" || p.amount === b.pickupFee
                            );
                            const refundRecord =
                              pickupPayment?.refunds?.[0] ||
                              (b.payments || []).flatMap((p: any) => p.refunds || [])[0];
                            const isRefundCompleted =
                              refundRecord?.status === "PROCESSED" || pickupPayment?.status === "REFUNDED";

                            const customerUpi =
                              b.customerUpiId ||
                              pickupPayment?.customerUpiId ||
                              refundRecord?.customerUpiId ||
                              (pickupPayment?.metadata as any)?.customerUpiId ||
                              (customer?.phone ? `${customer.phone.replace(/\D/g, "")}@upi` : null);

                            if (isRefundCompleted) {
                              return (
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>
                                    Pickup Fee ({formatINR(b.pickupFee)}) Refunded ✓
                                    {customerUpi && <span className="font-mono ml-1 text-emerald-900 font-semibold">({customerUpi})</span>}
                                  </span>
                                </span>
                              );
                            }

                            return (
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#155EEF] bg-[#eff4ff] px-2.5 py-1 rounded-lg border border-[#d1e0ff]">
                                <Clock className="w-3.5 h-3.5 text-[#155EEF]" />
                                <span>
                                  Pickup Fee ({formatINR(b.pickupFee)}) Returning in 2 - 3 Working Days
                                  {customerUpi && <span className="font-mono ml-1 text-blue-900 font-semibold">({customerUpi})</span>}
                                </span>
                              </span>
                            );
                          })()
                        ) : (
                          <span className="text-[11px] font-bold text-[#12B76A]">
                            {b.pickupFeePaid ? `Pickup Fee Paid ✓` : `Pickup Fee Unpaid`}
                          </span>
                        )}

                        <div className="flex items-center gap-2">
                          <a
                            href={buildWhatsAppSupportUrl({
                              whatsappNumber,
                              customerName: customer.name,
                              customerPhone: customer.phone,
                              bookingNumber: b.bookingNumber,
                              deviceLabel: `${b.brand} ${b.model}`,
                              bookingStatus: b.status,
                              message: "I have a question regarding this service booking.",
                            })}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all active:scale-95"
                          >
                            <WhatsAppIcon className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                          <Link
                            href={`/track?bookingNumber=${b.bookingNumber}&phone=${customer.phone}`}
                            className="px-3.5 py-1.5 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs flex items-center gap-1 shadow-xs transition-all active:scale-95"
                          >
                            <span>Track Live Status</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PRODUCT ORDERS */}
        {activeTab === "ORDERS" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-[#101828]">My Smartphone & Accessory Orders</h3>
                <p className="text-xs text-[#667085]">
                  Review previous purchases, delivery progress, and payment receipts.
                </p>
              </div>
              <Link
                href="/shop"
                className="px-4 py-2 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs flex items-center gap-1.5 shadow-xs"
              >
                <span>Shop More</span>
              </Link>
            </div>

            {productOrders.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200/90 p-12 text-center space-y-3">
                <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
                <h4 className="font-bold text-sm text-[#101828]">No Product Orders Yet</h4>
                <p className="text-xs text-[#667085] max-w-sm mx-auto">
                  Browse our collection of genuine smartphones, fast chargers, earbuds, and protective cases.
                </p>
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#155EEF] text-white font-bold text-xs shadow-xs"
                >
                  <span>Explore Shop</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {productOrders.map((o: any) => {
                  const isCancellable = [
                    "PENDING_PAYMENT",
                    "PAYMENT_COMPLETED",
                    "ORDER_CONFIRMED",
                    "PROCESSING",
                    "PACKED",
                    "READY_FOR_PICKUP",
                  ].includes(o.status);
                  const latestRefund = o.refunds?.[0] || o.payments?.flatMap((p: any) => p.refunds || [])?.[0];
                  const paidPmt = (o.payments || []).find((p: any) => p.status === "SUCCESS" || p.status === "REFUNDED");

                  return (
                    <div key={o.id} className="p-5 rounded-3xl border border-slate-200 bg-white shadow-xs space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-bold text-xs text-[#101828]">
                            {o.orderNumber}
                          </span>
                          <p className="text-[11px] text-[#667085] mt-0.5">
                            Ordered on {formatDate(o.createdAt)}
                          </p>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wide border ${
                            o.status === "PAYMENT_COMPLETED" || o.status === "REFUND_INITIATED"
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : o.status === "CANCELLED"
                              ? "bg-red-50 text-red-700 border-red-200"
                              : o.status === "REFUNDED" || o.status === "DELIVERED" || o.status === "ORDER_CONFIRMED"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : "bg-[#eff4ff] text-[#155EEF] border-[#d1e0ff]"
                          }`}
                        >
                          {o.status === "PAYMENT_COMPLETED"
                            ? "AWAITING ADMIN CALL"
                            : o.status === "REFUND_INITIATED"
                            ? "REFUND IN PROGRESS"
                            : o.status.replace(/_/g, " ")}
                        </span>
                      </div>

                      {o.status === "PAYMENT_COMPLETED" && (
                        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 font-medium flex items-start gap-2">
                          <Phone className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                          <span>
                            Payment received. Admin will call <strong>+91 {customer.phone}</strong> shortly to confirm delivery before placing your order.
                          </span>
                        </div>
                      )}

                      {o.status === "REFUND_INITIATED" && (
                        <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-[11px] text-blue-950 font-medium space-y-0.5">
                          <span className="font-bold block">Order Cancelled • Refund Initiated</span>
                          <span>
                            {formatINR(o.totalAmount)} will be returned to{" "}
                            <strong className="font-mono">{latestRefund?.customerUpiId || paidPmt?.customerUpiId || `${customer.phone}@upi`}</strong> in 2–3 working days.
                          </span>
                        </div>
                      )}

                      {o.status === "REFUNDED" && (
                        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-950 font-medium space-y-0.5">
                          <span className="font-bold block">Refund Completed ✓</span>
                          <span>
                            {formatINR(latestRefund?.amount || o.totalAmount)} refunded to{" "}
                            <strong className="font-mono">{latestRefund?.customerUpiId || `${customer.phone}@upi`}</strong>
                            {latestRefund?.gatewayRefundId ? ` (Ref: ${latestRefund.gatewayRefundId})` : ""}.
                          </span>
                        </div>
                      )}

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-[#667085]">Order Items:</span>
                          <span className="font-bold text-[#101828]">{o.items?.length || 1} Products</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[#667085]">Delivery Charge:</span>
                          <span className="font-bold text-[#101828]">
                            {o.deliveryFee > 0 ? formatINR(o.deliveryFee) : "FREE"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between font-bold text-sm text-[#101828] pt-1 border-t border-slate-200">
                          <span>Total Amount:</span>
                          <span className="font-mono">{formatINR(o.totalAmount)}</span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] text-[#667085]">
                          {o.deliveryType === "STORE_PICKUP" ? "Store Pickup" : "Doorstep Delivery"}
                        </span>

                        <div className="flex flex-wrap items-center gap-2">
                          {isCancellable && (
                            <button
                              type="button"
                              onClick={() => openCancelOrderModal(o)}
                              className="px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs flex items-center gap-1 transition-all active:scale-95"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Cancel Order</span>
                            </button>
                          )}
                          <a
                            href={buildWhatsAppSupportUrl({
                              whatsappNumber,
                              customerName: customer.name,
                              customerPhone: customer.phone,
                              orderNumber: o.orderNumber,
                              message: "I have a question regarding this product order.",
                            })}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all active:scale-95"
                          >
                            <WhatsAppIcon className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                          <Link
                            href={`/track?orderNumber=${o.orderNumber}&phone=${customer.phone}`}
                            className="px-3.5 py-1.5 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs flex items-center gap-1 shadow-xs transition-all active:scale-95"
                          >
                            <span>Track Order</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: WHATSAPP SUPPORT & NOTIFICATIONS */}
        {activeTab === "MESSAGES" && (() => {
          const selectedBooking = serviceBookings.find(
            (b: any) => `BOOKING:${b.id}` === waSelectedRef
          );
          const selectedOrder = productOrders.find(
            (o: any) => `ORDER:${o.id}` === waSelectedRef
          );
          const supportUrl = buildWhatsAppSupportUrl({
            whatsappNumber,
            customerName: customer.name,
            customerPhone: customer.phone,
            bookingNumber: selectedBooking?.bookingNumber,
            deviceLabel: selectedBooking
              ? `${selectedBooking.brand} ${selectedBooking.model}`
              : null,
            bookingStatus: selectedBooking?.status,
            orderNumber: selectedOrder?.orderNumber,
            message: waQuestion,
          });
          const quickQuestions = [
            "What is the current status of my repair?",
            "When will the technician arrive for pickup / delivery?",
            "I have a question about my repair quotation & pricing.",
            "I need help with a new mobile repair or product inquiry.",
          ];

          return (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left 2 Cols: WhatsApp Support Hub */}
              <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/90 shadow-xs flex flex-col overflow-hidden">
                {/* Header */}
                <div className="p-4 sm:p-5 bg-[#101828] text-white flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#25D366] text-white flex items-center justify-center shadow-md shadow-emerald-500/20 shrink-0">
                      <WhatsAppIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <div>
                      <h3 className="font-black text-sm sm:text-base flex items-center gap-1.5">
                        Mustafa Mobiles WhatsApp Support
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      </h3>
                      <p className="text-[11px] text-slate-300 font-medium">
                        ● Chat directly with our service & support team on WhatsApp
                      </p>
                    </div>
                  </div>
                  <span className="hidden sm:inline-flex text-[11px] bg-white/10 text-emerald-300 border border-white/15 px-3 py-1 rounded-full font-bold shrink-0">
                    WhatsApp Only
                  </span>
                </div>

                <div className="p-4 sm:p-6 space-y-4 sm:space-y-5 bg-[#f8fafc] flex-1">
                  {/* Customer Info Summary */}
                  <div className="p-3 sm:p-3.5 rounded-2xl bg-white border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs shadow-2xs">
                    <div className="flex items-center gap-2 text-[#101828] font-bold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Logged in as {customer.name}</span>
                    </div>
                    <span className="font-mono text-emerald-700 font-semibold">
                      +91 {customer.phone}
                    </span>
                  </div>

                  {/* Select Service Booking / Order / General */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-[#344054]">
                      What is your question about?
                    </label>
                    <select
                      value={waSelectedRef}
                      onChange={(e) => setWaSelectedRef(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm sm:text-xs text-[#101828] font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="GENERAL">General / New Service or Product Question</option>
                      {serviceBookings.map((b: any) => (
                        <option key={b.id} value={`BOOKING:${b.id}`}>
                          Service {b.bookingNumber} — {b.brand} {b.model} ({b.status.replace(/_/g, " ")})
                        </option>
                      ))}
                      {productOrders.map((o: any) => (
                        <option key={o.id} value={`ORDER:${o.id}`}>
                          Order {o.orderNumber} ({o.status.replace(/_/g, " ")})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quick Question Chips */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-[#344054]">
                      Quick service & support topics:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {quickQuestions.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => setWaQuestion(q)}
                          className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold text-left transition-all ${
                            waQuestion === q
                              ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                              : "bg-white border-slate-200 text-slate-700 hover:bg-emerald-50 hover:border-emerald-200"
                          }`}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Question Textarea */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-[#344054]">
                      Your Message for Support
                    </label>
                    <textarea
                      rows={4}
                      value={waQuestion}
                      onChange={(e) => setWaQuestion(e.target.value)}
                      placeholder="Write your service-related question, repair query, pickup timing request, or anything else..."
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-300 bg-white text-sm text-[#101828] focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                    />
                  </div>

                  {/* Launch WhatsApp CTA */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <p className="text-[11px] text-[#667085]">
                      Opens WhatsApp with your account & selected booking details pre-filled.
                    </p>
                    <a
                      href={supportUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs sm:text-sm shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 shrink-0 transition-all active:scale-95"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span>Continue on WhatsApp</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>

            {/* Right 1 Col: In-App Notifications Feed */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-5 space-y-4 h-[520px] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#155EEF]" />
                  <h4 className="font-black text-sm text-[#101828]">Account Notifications</h4>
                </div>
                <span className="text-[10px] font-bold text-[#155EEF] bg-blue-50 px-2 py-0.5 rounded-full">
                  {notifications.length} Total
                </span>
              </div>

              {notifications.length === 0 ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                  <p className="text-xs font-semibold">You're all caught up!</p>
                  <p className="text-[11px]">No pending account alerts.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 rounded-2xl border text-xs space-y-1 transition-all ${
                        !n.isRead
                          ? "bg-blue-50/60 border-blue-200 text-blue-950"
                          : "bg-slate-50 border-slate-200 text-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[11px] text-[#101828]">{n.title}</span>
                        <span className="text-[10px] text-slate-400">{formatDate(n.createdAt)}</span>
                      </div>
                      <p className="text-[11px] leading-relaxed">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
            </div>
          );
        })()}

        {/* TAB 4: SAVED ADDRESSES */}
        {activeTab === "ADDRESSES" && (
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 space-y-6">
            <div>
              <h3 className="text-lg font-black text-[#101828]">My Saved Pickup & Delivery Addresses</h3>
              <p className="text-xs text-[#667085]">
                Addresses are automatically verified against Mustafa Mobile's 20 KM doorstep coverage area.
              </p>
            </div>

            {addresses.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                No saved addresses yet. Addresses you use during service booking or checkout will be saved here automatically.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {addresses.map((addr: any) => (
                  <div key={addr.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#101828] flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#155EEF]" />
                        <span>{addr.label || "Home Address"}</span>
                      </span>
                      {addr.isDefault && (
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-[#344054] leading-relaxed">
                      {addr.doorNo}, {addr.street ? `${addr.street}, ` : ""}{addr.area}, {addr.city} - {addr.pincode}
                    </p>
                    {addr.landmark && (
                      <p className="text-[11px] text-[#667085]">
                        Landmark: {addr.landmark}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: PROFILE DETAILS */}
        {activeTab === "PROFILE" && (
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 space-y-6 max-w-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-black text-[#101828]">Customer Profile</h3>
                <p className="text-xs text-[#667085]">Manage your account details and contact preferences.</p>
              </div>
              {!isEditingProfile && (
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(true)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-[#101828] flex items-center gap-1.5"
                >
                  <Edit2 className="w-3.5 h-3.5 text-[#155EEF]" />
                  <span>Edit Profile</span>
                </button>
              )}
            </div>

            {isEditingProfile ? (
              <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
                <div>
                  <label className="block text-xs font-bold text-[#344054] mb-1">Full Name</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#155EEF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#344054] mb-1">Email Address</label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#155EEF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#344054] mb-1">Mobile Number (10 Digits)</label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#155EEF]"
                  />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-5 py-2.5 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs shadow-xs flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {savingProfile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    <span>Save Changes</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingProfile(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-[#344054] text-xs font-bold"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <div>
                    <span className="text-[#667085]">Customer Name:</span>
                    <p className="font-bold text-sm text-[#101828] mt-0.5">{customer.name}</p>
                  </div>
                  <div>
                    <span className="text-[#667085]">Mobile Number:</span>
                    <p className="font-mono font-bold text-sm text-[#101828] mt-0.5">+91 {customer.phone}</p>
                  </div>
                  <div>
                    <span className="text-[#667085]">Registered Email:</span>
                    <p className="font-bold text-xs text-[#101828] mt-0.5">{customer.email || "Not linked yet"}</p>
                  </div>
                  <div>
                    <span className="text-[#667085]">Account Status:</span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full mt-1">
                      <Check className="w-3 h-3" /> Active & Verified
                    </span>
                  </div>
                </div>

                {/* Direct Shop Contact */}
                <div className="p-4 bg-blue-50/60 rounded-2xl border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-xs text-[#101828]">Need Assistance with a Service?</h4>
                    <p className="text-[11px] text-[#667085] mt-0.5">
                      Call Mustafa Mobiles directly at No. 5 Maraimalai Adigal St, Trichy.
                    </p>
                  </div>
                  <a
                    href="tel:+916380166056"
                    className="px-4 py-2 rounded-xl bg-[#155EEF] text-white font-bold text-xs shadow-xs flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call Shop</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Cancel Order Modal */}
      {cancelOrderTarget && (
        <div className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-md p-5 sm:p-6 space-y-4 shadow-2xl border border-slate-200 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-[#101828]">
                  Cancel Order #{cancelOrderTarget.orderNumber}
                </h3>
                <p className="text-xs text-[#667085]">
                  Amount: {formatINR(cancelOrderTarget.totalAmount)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCancelOrderTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#344054] mb-1">
                  Cancellation Reason
                </label>
                <input
                  type="text"
                  value={cancelOrderReason}
                  onChange={(e) => setCancelOrderReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm sm:text-xs text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#155EEF]"
                />
              </div>

              {(cancelOrderTarget.payments || []).some((p: any) => p.status === "SUCCESS") && (
                <div>
                  <label className="block font-bold text-[#344054] mb-1">
                    UPI ID for Refund ({formatINR(cancelOrderTarget.totalAmount)})
                  </label>
                  <input
                    type="text"
                    value={cancelOrderUpi}
                    onChange={(e) => setCancelOrderUpi(e.target.value)}
                    placeholder="e.g. 9876543210@upi"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm sm:text-xs text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#155EEF]"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Refunds are processed back to your UPI within 2–3 working days.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setCancelOrderTarget(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs"
              >
                Keep Order
              </button>
              <button
                type="button"
                disabled={cancellingOrder}
                onClick={handleConfirmCancelOrder}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 disabled:opacity-50"
              >
                {cancellingOrder ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Cancelling...</span>
                  </>
                ) : (
                  <span>Confirm Cancellation</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
