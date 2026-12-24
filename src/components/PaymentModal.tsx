"use client";

import React, { useState, useEffect } from "react";
import QRCode from "qrcode";
import { formatINR } from "@/lib/utils";
import { Copy, Loader2, X } from "lucide-react";

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderData: {
    amount: number;
    paymentType: string;
    gatewayOrderId: string;
    bookingNumber?: string;
    orderNumber?: string;
    title?: string;
    customerPhone?: string;
    customerName?: string;
    customerUpiId?: string;
    businessUpiId?: string;
    bankName?: string;
    bankAccountName?: string;
    bankAccountNumber?: string;
    bankIfsc?: string;
  };
  /** Called once the UTR is saved. The payment is still waiting for the shop to verify it. */
  onSuccess: (result: { paymentId: string; transactionId: string }) => void;
}

export function PaymentModal({ isOpen, onClose, orderData, onSuccess }: PaymentModalProps) {
  const [utr, setUtr] = useState("");
  const [qr, setQr] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const upiId = orderData.businessUpiId || "";
  const payee = orderData.bankAccountName || "Mustafa Mobiles";
  const reference = orderData.bookingNumber || orderData.orderNumber || "Payment";
  const upiUri = upiId
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payee)}&am=${orderData.amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(reference)}`
    : "";

  useEffect(() => {
    if (!isOpen || !upiUri) return;
    // Generated in the browser, so the UPI details are not sent to any QR website
    QRCode.toDataURL(upiUri, { width: 384, margin: 1 }).then(setQr).catch(() => setQr(""));
  }, [isOpen, upiUri]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, busy, onClose]);

  if (!isOpen) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/payments/submit-utr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gatewayOrderId: orderData.gatewayOrderId, utr }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Could not save your UTR.");
      onSuccess({ paymentId: data.paymentId, transactionId: utr });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-navy-950/65 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pay-title"
        className="rise w-full sm:max-w-md max-h-[92dvh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl"
      >
        <div className="mx-5 flex items-start justify-between gap-3 border-b-2 border-navy-900 pt-5 pb-4">
          <div className="min-w-0">
            <h3 id="pay-title" className="text-2xl font-extrabold text-navy-900 tabular">
              Pay {formatINR(orderData.amount)} by UPI
            </h3>
            <p className="text-sm text-slate-600 break-words">{orderData.title || reference}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close payment screen"
            className="w-11 h-11 shrink-0 rounded-full hover:bg-slate-100 text-navy-900 flex items-center justify-center disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!upiId ? (
          <p className="p-5 text-base text-red-700">Online payment is not set up yet. Please contact the shop.</p>
        ) : (
          <div className="p-5 space-y-5">
            <div className="flex flex-col items-center gap-1">
              {qr ? (
                <img src={qr} alt={`UPI QR code to pay ${formatINR(orderData.amount)}`} className="w-52 h-52" />
              ) : (
                <div className="w-52 h-52 flex items-center justify-center">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(upiId);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="min-h-11 max-w-full flex items-center gap-2 text-base font-bold text-navy-900"
              >
                <span className="break-all">{upiId}</span>
                <Copy className="w-4 h-4 text-slate-500 shrink-0" aria-label="Copy UPI ID" />
                <span aria-live="polite" className="text-sm text-emerald-700">{copied ? "Copied" : ""}</span>
              </button>
              <p className="text-sm text-slate-600">Payee: {payee}</p>
            </div>

            <a href={upiUri} className="btn-secondary w-full sm:!hidden">
              Open UPI app
            </a>

            <form onSubmit={submit} className="space-y-3 border-t border-slate-200 pt-4">
              <label htmlFor="utr" className="field-label">
                After paying, enter the 12 digit UTR number
              </label>
              <input
                id="utr"
                inputMode="numeric"
                autoComplete="off"
                placeholder="12 digit number"
                value={utr}
                onChange={(e) => setUtr(e.target.value.replace(/\D/g, "").slice(0, 12))}
                className="field tabular tracking-widest"
              />
              {error && (
                <p role="alert" className="text-sm text-red-700">
                  {error}
                </p>
              )}
              <button type="submit" disabled={busy || utr.length !== 12} className="btn-primary w-full">
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                Submit for verification
              </button>
              <p className="text-sm text-slate-600">
                Your order is confirmed only after the shop checks the money in its bank.
              </p>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
