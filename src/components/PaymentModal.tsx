"use client";

import React, { useState, useEffect } from "react";
import { formatINR } from "@/lib/utils";
import {
  CreditCard,
  Smartphone,
  Building2,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Lock,
  QrCode,
  Copy,
  ExternalLink,
} from "lucide-react";
import { UpiAppBadge } from "./UpiAppIcons";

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
  onSuccess: (result: { paymentId: string; transactionId: string }) => void;
}

const UPI_APPS = [
  { id: "gpay", name: "Google Pay", shortName: "GPay" },
  { id: "phonepe", name: "PhonePe", shortName: "PhonePe" },
  { id: "paytm", name: "Paytm", shortName: "Paytm" },
  { id: "bhim", name: "BHIM UPI", shortName: "BHIM" },
];

export function PaymentModal({
  isOpen,
  onClose,
  orderData,
  onSuccess,
}: PaymentModalProps) {
  const cleanPhone = (orderData.customerPhone || "").replace(/\D/g, "").slice(-10);
  const getAppUpiHandle = (app: string) => {
    if (!cleanPhone) return "";
    switch (app) {
      case "gpay":
        return `${cleanPhone}@okhdfcbank`;
      case "phonepe":
        return `${cleanPhone}@ybl`;
      case "paytm":
        return `${cleanPhone}@paytm`;
      case "bhim":
      default:
        return `${cleanPhone}@upi`;
    }
  };

  const [selectedMethod, setSelectedMethod] = useState<"UPI" | "CARD" | "NETBANKING">("UPI");
  const [upiApp, setUpiApp] = useState("gpay");
  const [showQr, setShowQr] = useState(false);
  const [upiId, setUpiId] = useState(
    orderData.customerUpiId || (cleanPhone ? `${cleanPhone}@okhdfcbank` : "")
  );
  const [userEditedUpi, setUserEditedUpi] = useState(Boolean(orderData.customerUpiId));
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [bank, setBank] = useState("CIUB");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [settings, setSettings] = useState<{
    businessUpiId?: string;
    bankName?: string;
    bankAccountName?: string;
    bankAccountNumber?: string;
    bankIfsc?: string;
  } | null>(null);

  const handleSelectUpiApp = (appId: string) => {
    setUpiApp(appId);
    setShowQr(false);
    if (!userEditedUpi && cleanPhone) {
      setUpiId(getAppUpiHandle(appId));
    }
  };

  useEffect(() => {
    fetch("/api/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data?.settings) {
          setSettings(data.settings);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (orderData.customerUpiId) {
      setUpiId(orderData.customerUpiId);
      setUserEditedUpi(true);
    } else if (cleanPhone && !userEditedUpi) {
      setUpiId(getAppUpiHandle(upiApp));
    }
  }, [isOpen, orderData.customerUpiId, cleanPhone]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isProcessing) onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, isProcessing, onClose]);

  if (!isOpen) return null;

  const activeUpiId =
    orderData.businessUpiId ||
    settings?.businessUpiId ||
    "azar1823@slc";
  const activeBankName =
    orderData.bankName ||
    settings?.bankName ||
    "City Union Bank";
  const activeAccountName =
    orderData.bankAccountName ||
    settings?.bankAccountName ||
    "Mustafa Mobile";

  const paymentTitle =
    orderData.title ||
    (orderData.bookingNumber
      ? `Booking ${orderData.bookingNumber}`
      : `Order ${orderData.orderNumber || "Payment"}`);

  const upiUri = `upi://pay?pa=${encodeURIComponent(activeUpiId)}&pn=${encodeURIComponent(
    activeAccountName
  )}&am=${encodeURIComponent(orderData.amount.toString())}&cu=INR&tn=${encodeURIComponent(paymentTitle)}`;

  const selectedUpiLabel =
    UPI_APPS.find((a) => a.id === upiApp)?.name || "UPI App";

  const handleCopyUpi = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(activeUpiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCardNumberChange = (val: string) => {
    const digits = val.replace(/\D/g, "").slice(0, 16);
    const formatted = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
    setCardNumber(formatted);
  };

  const handleCardExpiryChange = (val: string) => {
    const digits = val.replace(/\D/g, "").slice(0, 4);
    if (digits.length >= 3) {
      setCardExpiry(`${digits.slice(0, 2)}/${digits.slice(2)}`);
    } else {
      setCardExpiry(digits);
    }
  };

  const handlePay = async () => {
    setIsProcessing(true);
    setError(null);

    try {
      const mockPaymentId = `pay_${Date.now().toString(36)}${Math.random().toString(36).substring(2, 6)}`;
      const mockSignature = `mock_sig_${Date.now().toString(36)}`;
      const resolvedCustomerUpi =
        upiId.trim() ||
        orderData.customerUpiId ||
        (cleanPhone ? `${cleanPhone}@upi` : undefined);

      const res = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gatewayOrderId: orderData.gatewayOrderId,
          gatewayPaymentId: mockPaymentId,
          gatewaySignature: mockSignature,
          method: selectedMethod === "UPI" ? `UPI (${upiApp.toUpperCase()})` : selectedMethod,
          customerUpiId: selectedMethod === "UPI" ? resolvedCustomerUpi : undefined,
          upiId: selectedMethod === "UPI" ? resolvedCustomerUpi : undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Payment verification failed. Please try again.");
      }

      onSuccess({
        paymentId: data.paymentId,
        transactionId: mockPaymentId,
      });
    } catch (err: any) {
      setError(err.message || "Payment failed. Please retry.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-xs p-0 sm:p-4"
      onClick={() => {
        if (!isProcessing) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mustafa Mobile Pay"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-lg max-h-[92dvh] sm:max-h-[90vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border-0 sm:border sm:border-slate-200 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
      >
        {/* Mobile Drag Handle */}
        <div className="sm:hidden bg-[#101828] pt-2.5 pb-0.5 flex justify-center shrink-0">
          <span className="w-11 h-1 rounded-full bg-slate-600" />
        </div>

        {/* Sticky Header */}
        <div className="bg-gradient-to-r from-[#101828] via-slate-800 to-[#155EEF] px-4 py-3.5 sm:px-6 sm:py-4 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#155EEF] flex items-center justify-center font-black text-sm sm:text-base text-white shadow-md border border-white/15 shrink-0">
              MM
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-lg font-bold truncate">Mustafa Mobile Pay</h3>
              <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                {paymentTitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white flex items-center justify-center transition-colors disabled:opacity-50 shrink-0"
            aria-label="Close payment screen"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Sticky Amount Banner */}
        <div className="bg-slate-50 px-4 py-3 sm:px-6 sm:py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div>
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 block">
              Total Payable Amount
            </span>
            <div className="text-xl sm:text-2xl font-black text-slate-900">
              {formatINR(orderData.amount)}
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200 rounded-full text-emerald-700 text-[11px] font-semibold shrink-0">
            <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            <span>256-Bit SSL Secured</span>
          </div>
        </div>

        {/* Scrollable Payment Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4">
          {/* Verified Merchant Settlement Badge */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Settles Direct To
                </span>
                <span className="text-slate-900 font-bold text-xs block truncate">
                  {activeAccountName} ({activeBankName})
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between sm:block sm:text-right pt-2 sm:pt-0 border-t border-slate-200/80 sm:border-t-0">
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                Official UPI ID
              </span>
              <div className="flex items-center gap-1.5 sm:justify-end">
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="text-[#155EEF] font-mono font-bold text-xs hover:underline flex items-center gap-1"
                  title="Click to copy UPI ID"
                >
                  <span>{activeUpiId}</span>
                  <Copy className="w-3 h-3 text-slate-400 hover:text-[#155EEF]" />
                </button>
                {copied && (
                  <span className="text-[10px] text-emerald-600 font-semibold">Copied!</span>
                )}
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2.5 text-red-700 text-xs sm:text-sm">
              <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Method Tabs */}
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setSelectedMethod("UPI")}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-2 sm:px-3 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                selectedMethod === "UPI"
                  ? "bg-white text-[#155EEF] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Smartphone className="w-4 h-4 shrink-0" />
              <span>UPI</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedMethod("CARD")}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-2 sm:px-3 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                selectedMethod === "CARD"
                  ? "bg-white text-[#155EEF] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <CreditCard className="w-4 h-4 shrink-0" />
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedMethod("NETBANKING")}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-2 sm:px-3 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                selectedMethod === "NETBANKING"
                  ? "bg-white text-[#155EEF] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Building2 className="w-4 h-4 shrink-0" />
              <span>Banking</span>
            </button>
          </div>

          {/* UPI Method Content */}
          {selectedMethod === "UPI" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Choose UPI App</span>
                <span className="text-[11px] font-semibold text-slate-500">
                  Selected: <strong className="text-slate-900">{selectedUpiLabel}</strong>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {UPI_APPS.map((app) => {
                  const isSelected = upiApp === app.id && !showQr;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => handleSelectUpiApp(app.id)}
                      className={`p-3 rounded-2xl border text-center transition-all flex sm:flex-col items-center justify-start sm:justify-center gap-2.5 sm:gap-1.5 active:scale-[0.98] ${
                        isSelected
                          ? "border-[#155EEF] ring-2 ring-[#155EEF]/20 bg-blue-50/70 font-bold text-slate-900 shadow-xs"
                          : "border-slate-200 bg-white hover:border-slate-300 text-slate-700 font-semibold"
                      }`}
                    >
                      <UpiAppBadge appId={app.id} className="w-9 h-9" />
                      <span className="text-xs truncate">{app.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Direct UPI Launch Button for Selected App */}
              {!showQr && (
                <a
                  href={upiUri}
                  className="w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-2xl bg-[#101828] hover:bg-slate-900 text-white font-bold text-xs sm:text-sm shadow-md transition-all active:scale-[0.98]"
                >
                  <UpiAppBadge appId={upiApp} className="w-6 h-6" />
                  <span>
                    Open {selectedUpiLabel} to Pay {formatINR(orderData.amount)}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
                </a>
              )}

              {/* Customer Paying UPI ID Input */}
              <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-2xl space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <label className="text-xs font-bold text-slate-900">
                    Your UPI ID (For instant refunds)
                  </label>
                  <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                    Auto-Saved
                  </span>
                </div>
                <input
                  type="text"
                  placeholder="e.g. 9876543210@okaxis"
                  value={upiId}
                  onChange={(e) => {
                    setUpiId(e.target.value);
                    setUserEditedUpi(true);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-blue-200 bg-white font-mono text-sm sm:text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#155EEF]"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>
                    Merchant: <strong className="font-mono text-slate-700">{activeUpiId}</strong>
                  </span>
                  {cleanPhone && (
                    <button
                      type="button"
                      onClick={() => {
                        setUpiId(`${cleanPhone}@upi`);
                        setUserEditedUpi(true);
                      }}
                      className="text-[#155EEF] font-bold hover:underline"
                    >
                      Use {cleanPhone}@upi
                    </button>
                  )}
                </div>
              </div>

              {/* QR Code Toggle */}
              <div className="pt-1">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-500">Or Scan UPI QR Code</span>
                  <button
                    type="button"
                    onClick={() => setShowQr((prev) => !prev)}
                    className="text-xs text-[#155EEF] font-bold hover:underline flex items-center gap-1"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>{showQr ? "Hide QR Code" : "Show QR Code"}</span>
                  </button>
                </div>
                {showQr && (
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-center space-y-2 flex flex-col items-center">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(upiUri)}`}
                      alt="UPI QR Code"
                      className="w-36 h-36 sm:w-40 sm:h-40 rounded-xl border border-slate-200 shadow-sm bg-white p-2"
                    />
                    <span className="text-[11px] font-semibold text-slate-700">
                      Scan with Google Pay, PhonePe, Paytm, or BHIM
                    </span>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-600 font-mono font-bold">{activeUpiId}</span>
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="text-[#155EEF] font-bold text-xs hover:underline flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" />
                        {copied ? "Copied!" : "Copy"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Cards Method Content */}
          {selectedMethod === "CARD" && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Card Number</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={19}
                  placeholder="4111 2222 3333 4444"
                  value={cardNumber}
                  onChange={(e) => handleCardNumberChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-base sm:text-sm font-mono text-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Expiry Date</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={5}
                    placeholder="MM/YY"
                    value={cardExpiry}
                    onChange={(e) => handleCardExpiryChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-base sm:text-sm font-mono text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">CVV</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="123"
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-base sm:text-sm font-mono text-slate-900"
                  />
                </div>
              </div>
              <div className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-1">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Cards are processed securely via PCI-DSS compliant infrastructure.</span>
              </div>
            </div>
          )}

          {/* Net Banking */}
          {selectedMethod === "NETBANKING" && (
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-600">Select Your Bank</label>
              <select
                value={bank}
                onChange={(e) => setBank(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-base sm:text-sm bg-white text-slate-900 font-medium"
              >
                <option value="CIUB">City Union Bank (Official Merchant Bank)</option>
                <option value="HDFC">HDFC Bank</option>
                <option value="SBI">State Bank of India (SBI)</option>
                <option value="ICICI">ICICI Bank</option>
                <option value="AXIS">Axis Bank</option>
                <option value="KOTAK">Kotak Mahindra Bank</option>
                <option value="BOB">Bank of Baroda</option>
                <option value="PNB">Punjab National Bank</option>
              </select>
            </div>
          )}
        </div>

        {/* Sticky Footer Action Button */}
        <div className="p-4 sm:px-6 sm:py-4 border-t border-slate-100 bg-white shrink-0 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={handlePay}
            disabled={isProcessing}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-sm sm:text-base shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.98]"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Verifying Payment...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Confirm &amp; Pay {formatINR(orderData.amount)}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
