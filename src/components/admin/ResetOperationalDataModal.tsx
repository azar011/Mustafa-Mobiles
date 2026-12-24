"use client";

import React, { useState, useEffect } from "react";
import {
  AlertTriangle,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  X,
  Users,
  Package,
  Wrench,
  CreditCard,
  MessageSquare,
  Truck,
  RotateCcw,
} from "lucide-react";

interface ResetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function ResetOperationalDataModal({
  isOpen,
  onClose,
  onSuccess,
}: ResetModalProps) {
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [summary, setSummary] = useState<{
    operationalData?: {
      serviceBookings: number;
      productOrders: number;
      payments: number;
      refunds: number;
      deliveries: number;
      quotations: number;
      chatMessages: number;
      notifications: number;
      reviews: number;
      totalOperationalRecords: number;
    };
    preservedData?: {
      customers: number;
      users: number;
      addresses: number;
      products: number;
    };
  } | null>(null);

  const [confirmText, setConfirmText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<any | null>(null);

  useEffect(() => {
    if (isOpen) {
      setConfirmText("");
      setErrorMsg(null);
      setSuccessResult(null);
      setLoadingSummary(true);

      fetch("/api/admin/reset-data")
        .then((res) => res.json())
        .then((data) => {
          if (data.operationalData) {
            setSummary(data);
          }
        })
        .catch((err) => {
          console.error("Failed to load reset summary:", err);
        })
        .finally(() => {
          setLoadingSummary(false);
        });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isConfirmed = confirmText.trim().toUpperCase() === "RESET";

  const handleExecuteReset = async () => {
    if (!isConfirmed || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/admin/reset-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: "RESET" }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || "Failed to reset operational data.");
      }

      setSuccessResult(data);
      if (onSuccess) {
        onSuccess();
      }
    } catch (err: any) {
      setErrorMsg(err.message || "An unexpected error occurred while resetting data.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-red-100 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 bg-red-50/70 border-b border-red-100 flex items-start justify-between relative">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-red-600 text-white flex items-center justify-center shadow-md shadow-red-200 shrink-0">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 font-bold text-[11px] uppercase tracking-wider mb-1">
                <AlertTriangle className="w-3 h-3 text-red-600" />
                Admin Danger Zone
              </div>
              <h2 className="text-xl font-black text-slate-900 leading-tight">
                Clear Operational Data
              </h2>
              <p className="text-xs text-slate-600">
                Wipe service bookings, orders & deliveries to start fresh from the beginning
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={submitting}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-white/80 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 flex-1">
          {successResult ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto ring-8 ring-emerald-50">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900">
                  Data Reset Successfully!
                </h3>
                <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
                  {successResult.message ||
                    "All operational bookings, orders, deliveries, and payment records have been cleared."}
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-left text-xs text-slate-600 space-y-1.5 max-w-sm mx-auto">
                <p className="font-bold text-slate-900 mb-1">Summary of Cleared Items:</p>
                <div className="flex justify-between">
                  <span>Service Bookings:</span>
                  <span className="font-bold text-red-600">{successResult.deletedCounts?.serviceBookings ?? 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>Product Orders:</span>
                  <span className="font-bold text-red-600">{successResult.deletedCounts?.productOrders ?? 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>Payments & Refunds:</span>
                  <span className="font-bold text-red-600">
                    {(successResult.deletedCounts?.payments ?? 0) + (successResult.deletedCounts?.refunds ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Chat Messages & Notifications:</span>
                  <span className="font-bold text-red-600">
                    {(successResult.deletedCounts?.chatMessages ?? 0) + (successResult.deletedCounts?.notifications ?? 0)}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200 text-emerald-700 font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  All Customer Accounts were Preserved
                </div>
              </div>

              <div className="pt-4">
                <button
                  onClick={() => {
                    onClose();
                    window.location.reload();
                  }}
                  className="px-6 py-3 bg-[#155EEF] hover:bg-blue-700 text-white font-bold rounded-xl shadow-md transition-all"
                >
                  Done & Refresh Console
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Preserved Data Notice (Crucial requirement highlighted in green) */}
              <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-2">
                <div className="flex items-center gap-2 text-emerald-900 font-black text-sm">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>Customer Accounts are 100% Preserved</span>
                </div>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  Your registered customer accounts, customer phone numbers, login profiles, saved addresses,
                  product catalog, and store settings <strong>will NOT be deleted</strong>. Only transactional order history and workbench service records will be cleared.
                </p>
                {summary?.preservedData && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
                    <div className="bg-white/80 p-2 rounded-xl border border-emerald-100">
                      <div className="text-slate-500">Customers</div>
                      <div className="font-black text-emerald-700 text-sm">{summary.preservedData.customers} Preserved</div>
                    </div>
                    <div className="bg-white/80 p-2 rounded-xl border border-emerald-100">
                      <div className="text-slate-500">Addresses</div>
                      <div className="font-black text-emerald-700 text-sm">{summary.preservedData.addresses} Preserved</div>
                    </div>
                    <div className="bg-white/80 p-2 rounded-xl border border-emerald-100">
                      <div className="text-slate-500">Products</div>
                      <div className="font-black text-emerald-700 text-sm">{summary.preservedData.products} Preserved</div>
                    </div>
                    <div className="bg-white/80 p-2 rounded-xl border border-emerald-100">
                      <div className="text-slate-500">User Accounts</div>
                      <div className="font-black text-emerald-700 text-sm">{summary.preservedData.users} Preserved</div>
                    </div>
                  </div>
                )}
              </div>

              {/* What will be cleared section */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <span className="flex items-center gap-1.5 text-red-600 font-black">
                    <Trash2 className="w-4 h-4" />
                    Data to be Permanently Cleared:
                  </span>
                  {loadingSummary && (
                    <span className="flex items-center gap-1 text-slate-400">
                      <Loader2 className="w-3 h-3 animate-spin" /> Counting...
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-3 bg-red-50/50 border border-red-100 rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-red-500" />
                      <span className="font-bold text-slate-800">Service Bookings</span>
                    </div>
                    <span className="font-mono font-bold text-red-700">
                      {summary?.operationalData?.serviceBookings ?? 0}
                    </span>
                  </div>

                  <div className="p-3 bg-red-50/50 border border-red-100 rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Package className="w-4 h-4 text-red-500" />
                      <span className="font-bold text-slate-800">Product Orders</span>
                    </div>
                    <span className="font-mono font-bold text-red-700">
                      {summary?.operationalData?.productOrders ?? 0}
                    </span>
                  </div>

                  <div className="p-3 bg-red-50/50 border border-red-100 rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-red-500" />
                      <span className="font-bold text-slate-800">Payments & Refunds</span>
                    </div>
                    <span className="font-mono font-bold text-red-700">
                      {(summary?.operationalData?.payments ?? 0) + (summary?.operationalData?.refunds ?? 0)}
                    </span>
                  </div>

                  <div className="p-3 bg-red-50/50 border border-red-100 rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Truck className="w-4 h-4 text-red-500" />
                      <span className="font-bold text-slate-800">Pickup & Deliveries</span>
                    </div>
                    <span className="font-mono font-bold text-red-700">
                      {summary?.operationalData?.deliveries ?? 0}
                    </span>
                  </div>

                  <div className="p-3 bg-red-50/50 border border-red-100 rounded-xl flex items-center justify-between sm:col-span-2">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-red-500" />
                      <span className="font-bold text-slate-800">Chat Messages & Notifications</span>
                    </div>
                    <span className="font-mono font-bold text-red-700">
                      {(summary?.operationalData?.chatMessages ?? 0) + (summary?.operationalData?.notifications ?? 0)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Error Message */}
              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-100 border border-red-200 text-xs text-red-800 font-bold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Confirmation Input */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <label htmlFor="admin-resetoperationaldatamodal-to-confirm-this-action-p" className="block text-xs font-bold text-slate-700">
                  To confirm this action, please type <span className="font-mono text-red-600 bg-red-50 px-1.5 py-0.5 rounded border border-red-200 font-black">RESET</span> below:
                </label>
                <input id="admin-resetoperationaldatamodal-to-confirm-this-action-p"
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type RESET to confirm"
                  disabled={submitting}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 font-mono font-bold placeholder:font-sans placeholder:font-normal focus:ring-2 focus:ring-red-500 focus:outline-none"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecuteReset}
                  disabled={!isConfirmed || submitting}
                  className={`px-6 py-2.5 rounded-xl text-white font-bold text-xs flex items-center gap-2 transition-all ${
                    isConfirmed && !submitting
                      ? "bg-red-600 hover:bg-red-700 shadow-md shadow-red-200 cursor-pointer"
                      : "bg-slate-300 text-slate-500 cursor-not-allowed"
                  }`}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Clearing All Operational Data...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      <span>Clear All Operational Data & Start Fresh</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
