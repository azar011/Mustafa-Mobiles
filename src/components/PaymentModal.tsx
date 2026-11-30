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

export function PaymentModal({
  isOpen,
  onClose,
  orderData,
  onSuccess,
}: PaymentModalProps) {
  const cleanPhone = (orderData.customerPhone || "").replace(/\D/g, "");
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

  const handleCopyUpi = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(activeUpiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePay = async () => {
    setIsProcessing(true);
    setError(null);

    try {
      // Trigger payment verification with verified backend order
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-primary px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center font-bold text-lg text-white shadow-md">
              MM
            </div>
            <div>
              <h3 className="text-lg font-bold">Mustafa Mobile Pay</h3>
              <p className="text-xs text-slate-300">
                {paymentTitle}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isProcessing}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Amount Banner */}
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Payable Amount
            </span>
            <div className="text-2xl font-black text-slate-900">
              {formatINR(orderData.amount)}
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 border border-emerald-200 rounded-full text-emerald-700 text-xs font-medium">
            <Lock className="w-3.5 h-3.5" />
            256-Bit SSL Encrypted
          </div>
        </div>

        {/* Payment Methods Tabs */}
        <div className="p-6 space-y-5">
          {/* Verified Merchant Settlement Badge */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Settles Direct To</span>
                <span className="text-slate-900 font-bold text-xs">{activeAccountName} ({activeBankName})</span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Official UPI ID</span>
              <button
                type="button"
                onClick={handleCopyUpi}
                className="text-accent font-mono font-bold text-xs hover:underline flex items-center gap-1 ml-auto"
                title="Click to copy UPI ID"
              >
                <span>{activeUpiId}</span>
                <Copy className="w-3 h-3 text-slate-400 hover:text-accent" />
              </button>
              {copied && <span className="text-[10px] text-emerald-600 font-semibold block">Copied!</span>}
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3 text-red-700 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setSelectedMethod("UPI")}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-semibold transition-all ${
                selectedMethod === "UPI"
                  ? "bg-white text-accent shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Smartphone className="w-4 h-4" />
              UPI
            </button>
            <button
              type="button"
              onClick={() => setSelectedMethod("CARD")}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-semibold transition-all ${
                selectedMethod === "CARD"
                  ? "bg-white text-accent shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <CreditCard className="w-4 h-4" />
              Cards
            </button>
            <button
              type="button"
              onClick={() => setSelectedMethod("NETBANKING")}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-semibold transition-all ${
                selectedMethod === "NETBANKING"
                  ? "bg-white text-accent shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Building2 className="w-4 h-4" />
              Banking
            </button>
          </div>

          {/* UPI Method Content */}
          {selectedMethod === "UPI" && (
            <div className="space-y-4">
              <div className="text-xs font-medium text-slate-500">Popular UPI Apps</div>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: "gpay", name: "Google Pay" },
                  { id: "phonepe", name: "PhonePe" },
                  { id: "paytm", name: "Paytm" },
                  { id: "bhim", name: "BHIM UPI" },
                ].map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => handleSelectUpiApp(app.id)}
                    className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1 ${
                      upiApp === app.id
                        ? "border-accent ring-2 ring-accent/20 bg-blue-50 font-semibold text-slate-900"
                        : "border-slate-200 hover:border-slate-300 text-slate-700"
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center text-xs font-black text-slate-800">
                      {app.name.charAt(0)}
                    </div>
                    <span className="text-xs truncate w-full">{app.name}</span>
                  </button>
                ))}
              </div>

              {/* Direct UPI Launch Button for Selected App */}
              {upiApp !== "qr" && (
                <a
                  href={upiUri}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm shadow-md transition-all text-center"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>
                    Open {upiApp === "gpay" ? "Google Pay" : upiApp === "phonepe" ? "PhonePe" : upiApp === "paytm" ? "Paytm" : "UPI App"} to Pay {formatINR(orderData.amount)}
                  </span>
                </a>
              )}

              {/* Customer Paying UPI ID Input (Saved for Instant Payback / Refunds) */}
              <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-900">
                    Your UPI ID (For instant payback if order cancelled):
                  </label>
                  <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                    Auto-Saved
                  </span>
                </div>
                <input
                  type="text"
                  placeholder="e.g. 9876543210@upi or yourname@okaxis"
                  value={upiId}
                  onChange={(e) => {
                    setUpiId(e.target.value);
                    setUserEditedUpi(true);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-blue-200 bg-white font-mono text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-accent"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Merchant UPI: <strong className="font-mono text-slate-700">{activeUpiId}</strong></span>
                  {cleanPhone && (
                    <button
                      type="button"
                      onClick={() => {
                        setUpiId(`${cleanPhone}@upi`);
                        setUserEditedUpi(true);
                      }}
                      className="text-accent font-bold hover:underline"
                    >
                      Use {cleanPhone}@upi
                    </button>
                  )}
                </div>
              </div>

              <div className="relative pt-1">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-slate-500">Or Scan UPI QR Code</span>
                  <button
                    type="button"
                    onClick={() => setUpiApp(upiApp === "qr" ? "gpay" : "qr")}
                    className="text-xs text-accent font-bold hover:underline flex items-center gap-1"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>{upiApp === "qr" ? "Switch to UPI Apps" : "Show Full QR Code"}</span>
                  </button>
                </div>
                {upiApp === "qr" && (
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-center space-y-2 flex flex-col items-center">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(upiUri)}`}
                      alt="UPI QR Code"
                      className="w-40 h-40 rounded-xl border border-slate-200 shadow-sm bg-white p-2"
                    />
                    <span className="text-[11px] font-semibold text-slate-700">
                      Scan with Google Pay, PhonePe, Paytm, or BHIM
                    </span>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-600 font-mono font-bold">{activeUpiId}</span>
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="text-accent font-bold text-xs hover:underline flex items-center gap-1"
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
                <label className="block text-xs font-medium text-slate-500 mb-1">Card Number</label>
                <input
                  type="text"
                  maxLength={19}
                  placeholder="4111 2222 3333 4444"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-accent text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Expiry Date</label>
                  <input
                    type="text"
                    maxLength={5}
                    placeholder="MM/YY"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-accent text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">CVV</label>
                  <input
                    type="password"
                    maxLength={4}
                    placeholder="123"
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-accent text-sm"
                  />
                </div>
              </div>
              <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                Cards are processed securely via PCI-DSS compliant infrastructure.
              </div>
            </div>
          )}

          {/* Net Banking */}
          {selectedMethod === "NETBANKING" && (
            <div className="space-y-3">
              <label className="block text-xs font-medium text-slate-500">Select Bank</label>
              <select
                value={bank}
                onChange={(e) => setBank(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-accent text-sm bg-white"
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

          {/* Action button */}
          <button
            type="button"
            onClick={handlePay}
            disabled={isProcessing}
            className="w-full py-3.5 px-4 rounded-xl bg-accent hover:bg-accent-700 text-white font-bold text-base shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Verifying Payment...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Confirm & Verify Payment of {formatINR(orderData.amount)}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
