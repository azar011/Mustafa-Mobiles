"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { formatINR, formatDate } from "@/lib/utils";
import { PaymentModal } from "@/components/PaymentModal";
import Link from "next/link";
import {
  Search,
  Wrench,
  Smartphone,
  Truck,
  CheckCircle2,
  Clock,
  AlertCircle,
  AlertTriangle,
  Navigation,
  FileText,
  CreditCard,
  Printer,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  User,
  MapPin,
  Loader2,
  XCircle,
  Check,
  ArrowRight,
  Sparkles,
  Phone,
  X,
} from "lucide-react";

export default function TrackPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#155EEF] mx-auto" />
          <p className="text-xs text-[#667085] mt-2">Loading Live Tracking...</p>
        </div>
      }
    >
      <TrackContent />
    </Suspense>
  );
}

// 11 Timeline Stages as specified
const TIMELINE_STAGES = [
  { key: "BOOKING_CONFIRMED", label: "Pickup Requested", icon: Phone },
  { key: "PICKUP_SCHEDULED", label: "Pickup Accepted", icon: CheckCircle2 },
  { key: "DEVICE_COLLECTED", label: "Device Collected", icon: Truck },
  { key: "RECEIVED_AT_SHOP", label: "Received at Shop", icon: MapPin },
  { key: "INSPECTION_COMPLETED", label: "Inspection Completed", icon: ShieldCheck },
  { key: "QUOTATION_SENT", label: "Quotation Sent", icon: FileText },
  { key: "REPAIR_APPROVED", label: "Repair Approved", icon: Check },
  { key: "REPAIR_IN_PROGRESS", label: "Repair in Progress", icon: Wrench },
  { key: "REPAIR_COMPLETED", label: "Repair Completed", icon: CheckCircle2 },
  { key: "OUT_FOR_DELIVERY", label: "Out for Delivery", icon: Truck },
  { key: "DELIVERED", label: "Delivered", icon: CheckCircle2 },
];

const STAGE_DESCRIPTIONS: Record<number, string> = {
  0: "Pickup request received! Admin will call you shortly to confirm your device issue and accept or reject the pickup.",
  1: "Admin called and accepted your pickup! Doorstep device collection is now scheduled.",
  2: "Device collected from your doorstep and in transit to shop.",
  3: "Device safely received at Mustafa Mobile workshop desk.",
  4: "Certified diagnostics completed by technician. Preparing estimate.",
  5: "Official repair quotation prepared. Review & approve below.",
  6: "Quotation approved by you. Technician is servicing device.",
  7: "Repair actively underway with original OEM replacement components.",
  8: "Repair completed and passed quality tests. Preparing return.",
  9: "Repaired device is out for delivery back to your doorstep.",
  10: "Device delivered to customer and service complete. Thank you!",
};

function getStageIndex(status: string): number {
  const map: Record<string, number> = {
    PENDING_PAYMENT: 0,
    PAYMENT_COMPLETED: 0,
    PICKUP_REQUESTED: 0,
    PICKUP_ASSIGNED: 1,
    PICKUP_SCHEDULED: 1,
    DEVICE_PICKED_UP: 2,
    RECEIVED_AT_SHOP: 3,
    UNDER_INSPECTION: 4,
    INSPECTION_COMPLETED: 4,
    REPAIR_ESTIMATE_PREPARED: 5,
    AWAITING_CUSTOMER_APPROVAL: 5,
    QUOTATION_SENT: 5,
    REPAIR_APPROVED: 6,
    REPAIR_IN_PROGRESS: 7,
    REPAIR_COMPLETED: 8,
    READY_FOR_DELIVERY: 8,
    DELIVERY_ASSIGNED: 9,
    OUT_FOR_DELIVERY: 9,
    DELIVERED: 10,
    CANCELLED: -1,
  };
  return map[status] ?? 0;
}

function TrackContent() {
  const searchParams = useSearchParams();
  const initBooking = searchParams.get("bookingNumber") || "";
  const initOrder = searchParams.get("orderNumber") || "";
  const initPhone = searchParams.get("phone") || "";

  const [refNumber, setRefNumber] = useState(initBooking || initOrder);
  const [phone, setPhone] = useState(initPhone);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [bookingData, setBookingData] = useState<any>(null);
  const [orderData, setOrderData] = useState<any>(null);

  // Customer Quotation Decision state
  const [submittingDecision, setSubmittingDecision] = useState(false);
  const [decisionNotes, setDecisionNotes] = useState("");
  const [paymentOrder, setPaymentOrder] = useState<any>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [generatingPayment, setGeneratingPayment] = useState(false);
  const [showAllTimelineStages, setShowAllTimelineStages] = useState(false);

  // Order cancellation state
  const [cancelOrderOpen, setCancelOrderOpen] = useState(false);
  const [cancelOrderReason, setCancelOrderReason] = useState("Changed my mind / ordered by mistake");
  const [cancelOrderUpi, setCancelOrderUpi] = useState("");
  const [cancellingOrder, setCancellingOrder] = useState(false);

  // Initiate direct online payment for quotation or pickup fee
  const handleInitiatePayment = async (type: "REPAIR_QUOTATION" | "PICKUP_FEE") => {
    if (!bookingData?.id) return;
    setGeneratingPayment(true);
    try {
      const res = await fetch(`/api/bookings/${bookingData.id}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type }),
      });
      const data = await res.json();
      if (!res.ok || !data.paymentOrder) {
        throw new Error(data.error || "Failed to initialize payment gateway.");
      }
      setPaymentOrder(data.paymentOrder);
      setIsPaymentModalOpen(true);
    } catch (e: any) {
      alert(e.message || "Failed to start payment. Please try again.");
    } finally {
      setGeneratingPayment(false);
    }
  };

  const handleTrack = async (ref = refNumber, ph = phone) => {
    if (!ref.trim() || !ph.trim()) {
      setError("Please provide both your Reference Number and 10-digit Mobile Number.");
      return;
    }

    setLoading(true);
    setError(null);
    setBookingData(null);
    setOrderData(null);

    const isOrder = ref.toUpperCase().includes("ORD");

    try {
      if (isOrder) {
        const res = await fetch(
          `/api/orders/track?orderNumber=${encodeURIComponent(ref.trim())}&phone=${encodeURIComponent(ph.trim())}`
        );
        const data = await res.json();
        if (!res.ok || !data.order) {
          throw new Error(data.error || "Order not found. Please verify details.");
        }
        setOrderData(data.order);
      } else {
        const res = await fetch(
          `/api/bookings/track?bookingNumber=${encodeURIComponent(ref.trim())}&phone=${encodeURIComponent(ph.trim())}`
        );
        const data = await res.json();
        if (!res.ok || !data.booking) {
          throw new Error(data.error || "Service booking not found. Please verify details.");
        }
        setBookingData(data.booking);
      }
    } catch (err: any) {
      setError(err.message || "Failed to locate your reference.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if ((initBooking || initOrder) && initPhone) {
      handleTrack(initBooking || initOrder, initPhone);
    }
  }, [initBooking, initOrder, initPhone]);

  // Auto-refresh active booking status so admin Accept/Reject reflects automatically
  useEffect(() => {
    if (!bookingData?.bookingNumber || !phone) return;
    if (["DELIVERED", "CANCELLED"].includes(bookingData.status)) return;

    const refreshBooking = async () => {
      try {
        const res = await fetch(
          `/api/bookings/track?bookingNumber=${encodeURIComponent(bookingData.bookingNumber)}&phone=${encodeURIComponent(phone.trim())}`
        );
        const data = await res.json();
        if (res.ok && data.booking) {
          setBookingData(data.booking);
        }
      } catch {}
    };

    const interval = setInterval(refreshBooking, 12000);
    window.addEventListener("focus", refreshBooking);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", refreshBooking);
    };
  }, [bookingData?.bookingNumber, bookingData?.status, phone]);

  // Auto-refresh active product order status
  useEffect(() => {
    if (!orderData?.orderNumber || !phone) return;
    if (["DELIVERED", "CANCELLED", "REFUNDED"].includes(orderData.status)) return;

    const refreshOrder = async () => {
      try {
        const res = await fetch(
          `/api/orders/track?orderNumber=${encodeURIComponent(orderData.orderNumber)}&phone=${encodeURIComponent(phone.trim())}`
        );
        const data = await res.json();
        if (res.ok && data.order) {
          setOrderData(data.order);
        }
      } catch {}
    };

    const interval = setInterval(refreshOrder, 12000);
    window.addEventListener("focus", refreshOrder);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", refreshOrder);
    };
  }, [orderData?.orderNumber, orderData?.status, phone]);

  const handleCancelOrder = async () => {
    if (!orderData?.id) return;
    setCancellingOrder(true);
    try {
      const res = await fetch(`/api/orders/${orderData.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: cancelOrderReason,
          phone,
          customerUpiId: cancelOrderUpi.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to cancel order.");
      }
      setCancelOrderOpen(false);
      await handleTrack(orderData.orderNumber, phone);
    } catch (err: any) {
      alert(err.message || "Failed to cancel order.");
    } finally {
      setCancellingOrder(false);
    }
  };

  // Customer quotation approval/rejection
  const handleQuotationDecision = async (approved: boolean) => {
    if (!bookingData?.id) return;
    setSubmittingDecision(true);
    try {
      const res = await fetch(`/api/bookings/${bookingData.id}/quotation`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          approved,
          customerNotes: decisionNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to process decision.");

      if (approved && data.paymentOrder) {
        setPaymentOrder(data.paymentOrder);
        setIsPaymentModalOpen(true);
      } else {
        alert(approved ? "Quotation Approved! Repair will begin." : "Quotation Rejected. Return delivery will be coordinated.");
        handleTrack();
      }
    } catch (e: any) {
      alert(e.message || "Error submitting decision");
    } finally {
      setSubmittingDecision(false);
    }
  };

  const activeStageIdx = bookingData ? getStageIndex(bookingData.status) : 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Title */}
      <div className="text-center space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eff4ff] text-[#155EEF] font-bold text-xs uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          Live Status Tracker
        </span>
        <h1 className="text-3xl font-black text-[#101828] tracking-tight">
          Track Repair Service & Quotation
        </h1>
        <p className="text-xs sm:text-sm text-[#667085] max-w-lg mx-auto">
          Enter your Booking Reference (e.g. MM-SRV-2026-...) or Order Number and registered mobile number.
        </p>
      </div>

      {/* Search Input Box */}
      <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/90 shadow-sm max-w-2xl mx-auto space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleTrack();
          }}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3"
        >
          <div className="sm:col-span-6">
            <label className="block text-xs font-bold text-[#344054] mb-1">
              Booking / Order Reference # *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. MM-SRV-2026-00001"
              value={refNumber}
              onChange={(e) => setRefNumber(e.target.value.toUpperCase())}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-[#101828]"
            />
          </div>

          <div className="sm:col-span-6">
            <label className="block text-xs font-bold text-[#344054] mb-1">
              Registered Mobile Number *
            </label>
            <input
              type="tel"
              required
              maxLength={10}
              placeholder="e.g. 9826012345"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-[#101828]"
            />
          </div>

          <div className="sm:col-span-12 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Searching Records...</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  <span>Track Status</span>
                </>
              )}
            </button>
          </div>
        </form>

        {error && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* ================= SERVICE BOOKING RESULTS ================= */}
      {bookingData && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-6">
            {/* Header info */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-100 gap-4">
              <div>
                <span className="text-xs font-bold text-[#667085] uppercase tracking-wider">
                  Mobile Service Request
                </span>
                <h2 className="text-2xl font-black text-[#101828] mt-0.5">
                  {bookingData.bookingNumber}
                </h2>
                <p className="text-xs text-[#667085]">
                  Created on {formatDate(bookingData.createdAt)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className={`px-3.5 py-1.5 rounded-xl font-bold text-xs uppercase tracking-wide border ${
                  bookingData.status === "CANCELLED"
                    ? "bg-red-50 text-red-700 border-red-200"
                    : bookingData.status === "PICKUP_REQUESTED"
                    ? "bg-amber-50 text-amber-800 border-amber-200"
                    : bookingData.status === "PICKUP_ASSIGNED"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-[#eff4ff] text-[#155EEF] border-[#d1e0ff]"
                }`}>
                  {bookingData.status === "CANCELLED"
                    ? "PICKUP REJECTED / CANCELLED"
                    : bookingData.status === "PICKUP_REQUESTED"
                    ? "AWAITING ADMIN CALL"
                    : bookingData.status === "PICKUP_ASSIGNED"
                    ? "PICKUP ACCEPTED ✓"
                    : bookingData.status.replace(/_/g, " ")}
                </span>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="p-2 rounded-xl border border-slate-200 text-[#344054] hover:bg-slate-50"
                  title="Print Record"
                >
                  <Printer className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* AWAITING ADMIN CALL / PICKUP ACCEPTED DECISION BANNERS */}
            {bookingData.status === "PICKUP_REQUESTED" && (
              <div className="p-5 bg-amber-50/90 border-2 border-amber-200 rounded-2xl flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Phone className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-black text-amber-950 text-sm sm:text-base">
                    Awaiting Admin Confirmation Call
                  </h3>
                  <p className="text-xs text-amber-900 leading-relaxed">
                    Mustafa Mobiles has received your pickup request. Our admin will call <strong>+91 {bookingData.customer?.phone}</strong> to confirm your device details and either <strong>Accept</strong> or <strong>Reject</strong> the pickup.
                  </p>
                </div>
              </div>
            )}

            {bookingData.status === "PICKUP_ASSIGNED" && (
              <div className="p-5 bg-emerald-50/90 border-2 border-emerald-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-black text-emerald-950 text-sm sm:text-base">
                      Pickup Accepted & Scheduled ✓
                    </h3>
                    <p className="text-xs text-emerald-900 leading-relaxed">
                      Admin confirmed and accepted your pickup! Our technician is scheduled to collect your {bookingData.brand} {bookingData.model}.
                    </p>
                  </div>
                </div>
                {!bookingData.pickupFeePaid && (
                  <button
                    type="button"
                    onClick={() => handleInitiatePayment("PICKUP_FEE")}
                    disabled={generatingPayment}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shrink-0 shadow-xs"
                  >
                    Pay Pickup Fee ({formatINR(bookingData.pickupFee)})
                  </button>
                )}
              </div>
            )}

            {/* REJECTED / CANCELLED ALERT CARD */}
            {bookingData.status === "CANCELLED" ? (
              <div className="p-6 bg-red-50/80 border-2 border-red-300 rounded-3xl space-y-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-2xl bg-red-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <X className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-red-950 text-base">
                      Service Request Rejected / Cancelled by Mustafa Mobile
                    </h3>
                    <p className="text-xs text-red-800 mt-1">
                      This doorstep pickup or repair request has been closed. Please see the official reason and next steps below.
                    </p>
                  </div>
                </div>

                {/* Rejection Reason & Admin Explanation */}
                <div className="p-4 bg-white rounded-2xl border border-red-200 space-y-1.5">
                  <span className="text-[10px] font-bold text-red-700 uppercase tracking-wider block">
                    Admin / Technician Reason:
                  </span>
                  <p className="text-sm font-bold text-[#101828]">
                    {bookingData.statusHistory?.find((h: any) => h.status === "CANCELLED")?.comment ||
                      bookingData.inspectionNotes ||
                      "Pickup request rejected by shop administration."}
                  </p>
                </div>

                {/* Pickup Fee Refund Status Card */}
                {bookingData.pickupFeePaid && (() => {
                  const pickupPayment = (bookingData.payments || []).find(
                    (p: any) => p.paymentType === "PICKUP_FEE" || p.amount === bookingData.pickupFee
                  );
                  const refundRecord =
                    pickupPayment?.refunds?.[0] ||
                    (bookingData.payments || []).flatMap((p: any) => p.refunds || [])[0];
                  const isRefundCompleted =
                    refundRecord?.status === "PROCESSED" || pickupPayment?.status === "REFUNDED";
                  const customerUpi =
                    bookingData.customerUpiId ||
                    pickupPayment?.customerUpiId ||
                    refundRecord?.customerUpiId ||
                    (pickupPayment?.metadata as any)?.customerUpiId ||
                    (bookingData.customer?.phone ? `${bookingData.customer.phone.replace(/\D/g, "")}@upi` : null);

                  if (isRefundCompleted) {
                    return (
                      <div className="p-4 sm:p-5 bg-emerald-50 border-2 border-emerald-300 rounded-2xl space-y-2.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                            <span className="font-bold text-emerald-950 text-sm">
                              Pickup Fee Refund Completed
                            </span>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-600 text-white shadow-xs">
                            Refunded ✓
                          </span>
                        </div>
                        <p className="text-xs text-emerald-900 leading-relaxed">
                          Your pickup fee of <strong>{formatINR(bookingData.pickupFee)}</strong> has been successfully returned and paid back to your UPI account {customerUpi && <strong className="font-mono bg-white px-2 py-0.5 rounded border border-emerald-300 text-emerald-950">({customerUpi})</strong>}.
                        </p>
                        <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-emerald-800">
                          {refundRecord?.gatewayRefundId && (
                            <span className="bg-white/90 px-3 py-1 rounded-xl border border-emerald-200 font-mono font-bold">
                              Reference: {refundRecord.gatewayRefundId}
                            </span>
                          )}
                          {refundRecord?.processedAt && (
                            <span>Refunded on: <strong>{formatDate(refundRecord.processedAt)}</strong></span>
                          )}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="p-4 sm:p-5 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-300 rounded-2xl space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Clock className="w-5 h-5 text-[#155EEF] animate-pulse" />
                          <span className="font-bold text-blue-950 text-sm">
                            Pickup Fee Return In Progress
                          </span>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#155EEF] text-white shadow-xs">
                          Returning in 2 - 3 Days
                        </span>
                      </div>
                      <p className="text-xs text-blue-900 leading-relaxed">
                        Since this doorstep request was cancelled, your paid pickup fee of <strong>{formatINR(bookingData.pickupFee)}</strong> will be returned to your original payment UPI {customerUpi && <strong className="font-mono bg-white px-2 py-0.5 rounded border border-blue-200 text-[#155EEF]">({customerUpi})</strong>} within <strong>2 to 3 working days</strong>.
                      </p>
                      <div className="p-2.5 rounded-xl bg-white/80 border border-blue-100 flex items-center justify-between text-xs text-blue-950">
                        <span className="text-[#667085] font-medium">Refund Amount:</span>
                        <span className="font-mono font-black text-sm text-[#101828]">
                          {formatINR(bookingData.pickupFee)}
                        </span>
                      </div>
                      <p className="text-[10px] text-blue-700">
                        Our shop administration initiates the refund automatically. If you do not receive the amount after 3 working days, please contact Mustafa Mobiles at <strong>+91 63801 66056</strong>.
                      </p>
                    </div>
                  );
                })()}

                {/* Visit Shop Guidance */}
                <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-2xl text-xs text-amber-950 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-amber-900">
                    <MapPin className="w-4 h-4 text-amber-600" />
                    <span>In-Store Walk-in Diagnostic Welcome</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-amber-900">
                    If your location exceeds our 20 KM doorstep boundary or your device is defective beyond regular mobile service, you are welcome to bring your smartphone directly to our physical repair center:
                  </p>
                  <p className="font-bold text-[#101828]">
                    Mustafa Mobiles, No. 5, Maraimalai Adigal Street, Near PKM Sports, Subramaniyapuram, Trichy - 620020.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <a
                      href="https://maps.app.goo.gl/b7Yb9sz7X8rMwiSX6"
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-2 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs flex items-center gap-1.5 shadow-xs"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Get Directions on Google Maps</span>
                    </a>
                    <a
                      href="tel:+916380166056"
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call Mustafa: +91 63801 66056</span>
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              /* Visual Progress Timeline (Responsive Mobile Stepper + Desktop Timeline) */
              <div className="p-4 sm:p-6 bg-[#f8fafc] border border-slate-200/90 rounded-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-[#101828] flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#155EEF]" />
                    <span>Service Progress Timeline</span>
                  </h3>
                  <span className="text-xs font-mono font-bold text-[#155EEF] bg-[#eff4ff] px-2.5 py-1 rounded-md">
                    {Math.min(100, Math.round(((activeStageIdx + 1) / 11) * 100))}% Complete
                  </span>
                </div>

                {/* --- A. MOBILE VIEW (< md) : Compact Stage Stepper Card + Expandable Vertical Timeline --- */}
                <div className="block md:hidden space-y-3">
                  <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-[#eff4ff] text-[#155EEF] ring-2 ring-[#d1e0ff] flex items-center justify-center shrink-0">
                          {React.createElement(TIMELINE_STAGES[activeStageIdx]?.icon || CheckCircle2, {
                            className: "w-5 h-5",
                          })}
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-[#155EEF] uppercase tracking-wider block">
                            Stage {activeStageIdx + 1} of 11
                          </span>
                          <h4 className="text-sm font-black text-[#101828]">
                            {TIMELINE_STAGES[activeStageIdx]?.label}
                          </h4>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-[#edfcf2] text-[#12B76A] font-bold text-[10px] shrink-0">
                        In Progress
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-[#155EEF] h-2 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.round(((activeStageIdx + 1) / 11) * 100))}%` }}
                      ></div>
                    </div>

                    {/* Stage Description Context */}
                    <p className="text-xs text-[#344054] leading-relaxed bg-[#f8fafc] p-2.5 rounded-lg border border-slate-100">
                      {STAGE_DESCRIPTIONS[activeStageIdx] || "Service order is being processed by our shop technician."}
                    </p>

                    {/* Toggle All Stages */}
                    <button
                      type="button"
                      onClick={() => setShowAllTimelineStages(!showAllTimelineStages)}
                      className="w-full pt-2 flex items-center justify-center gap-1.5 text-xs font-bold text-[#155EEF] hover:text-[#0040C1] transition-colors"
                    >
                      <span>{showAllTimelineStages ? "Hide Stage History" : "View All 11 Stages"}</span>
                      {showAllTimelineStages ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {/* Expandable Vertical Timeline on Mobile */}
                  {showAllTimelineStages && (
                    <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs space-y-3 animate-in fade-in duration-200">
                      <div className="relative pl-6 space-y-4">
                        {/* Vertical Connecting Line */}
                        <div className="absolute left-2.5 top-2 bottom-2 w-0.5 bg-slate-200"></div>

                        {TIMELINE_STAGES.map((st, idx) => {
                          const isDone = activeStageIdx > idx;
                          const isCurrent = activeStageIdx === idx;
                          return (
                            <div key={st.key} className="relative flex items-start gap-3">
                              <div
                                className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                                  isDone
                                    ? "bg-[#12B76A] text-white"
                                    : isCurrent
                                    ? "bg-[#155EEF] text-white ring-4 ring-[#d1e0ff]"
                                    : "bg-white border-2 border-slate-300 text-slate-400"
                                }`}
                              >
                                {isDone ? "✓" : idx + 1}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p
                                  className={`text-xs font-bold leading-tight ${
                                    isCurrent
                                      ? "text-[#155EEF]"
                                      : isDone
                                      ? "text-[#101828]"
                                      : "text-slate-400"
                                  }`}
                                >
                                  {st.label}
                                </p>
                                {isCurrent && (
                                  <span className="inline-block mt-0.5 text-[10px] font-bold text-[#155EEF] bg-[#eff4ff] px-2 py-0.5 rounded">
                                    Current Status
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* --- B. DESKTOP VIEW (>= md) : Full Horizontal Timeline with Connecting Bar --- */}
                <div className="hidden md:block overflow-x-auto pb-2">
                  <div className="min-w-[700px] flex items-center justify-between relative pt-2">
                    {/* Connecting Line */}
                    <div className="absolute left-4 right-4 top-6 h-0.5 bg-slate-200 -z-0"></div>

                    {TIMELINE_STAGES.map((st, idx) => {
                      const isDone = activeStageIdx >= idx;
                      const isCurrent = activeStageIdx === idx;
                      return (
                        <div key={st.key} className="flex flex-col items-center text-center relative z-10 w-24">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs transition-all ${
                              isDone
                                ? "bg-[#12B76A] text-white shadow-xs"
                                : isCurrent
                                ? "bg-[#155EEF] text-white ring-4 ring-[#d1e0ff]"
                                : "bg-white border-2 border-slate-300 text-slate-400"
                            }`}
                          >
                            {isDone ? <Check className="w-4 h-4" /> : <st.icon className="w-4 h-4" />}
                          </div>
                          <span
                            className={`text-[10px] mt-2 font-bold leading-tight ${
                              isCurrent
                                ? "text-[#155EEF]"
                                : isDone
                                ? "text-[#101828]"
                                : "text-slate-400"
                            }`}
                          >
                            {st.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Device & Customer Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4 text-xs">
              <div className="p-3 sm:p-4 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[#667085] text-[11px] sm:text-xs">Device</span>
                <p className="font-bold text-[#101828] text-xs sm:text-sm mt-0.5 truncate">
                  {bookingData.brand} {bookingData.model}
                </p>
              </div>
              <div className="p-3 sm:p-4 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[#667085] text-[11px] sm:text-xs">Service Category</span>
                <p className="font-bold text-[#101828] text-xs sm:text-sm mt-0.5 truncate">
                  {bookingData.serviceCategory?.name || "Diagnostics"}
                </p>
              </div>
              <div className={`p-3 sm:p-4 rounded-xl border ${
                bookingData.distanceKm > 20
                  ? "bg-amber-50 border-amber-300 ring-2 ring-amber-400/20"
                  : "bg-slate-50 border-slate-100"
              }`}>
                <span className="text-[#667085] text-[11px] sm:text-xs">Pickup Distance</span>
                <p className="font-bold text-[#101828] text-xs sm:text-sm mt-0.5 flex items-center gap-1.5 flex-wrap">
                  <span>
                    {bookingData.distanceKm && bookingData.distanceKm > 0
                      ? `${bookingData.distanceKm} KM`
                      : "Local Service Area"}
                  </span>
                  {bookingData.distanceKm > 20 ? (
                    <span className="text-[9px] sm:text-[10px] text-amber-900 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded-full font-black">
                      Exceeds 20 KM
                    </span>
                  ) : (
                    <span className="text-[9px] sm:text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full font-bold">
                      Within 20 KM
                    </span>
                  )}
                </p>
              </div>
              <div className="p-3 sm:p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col justify-between">
                <div>
                  <span className="text-[#667085] text-[11px] sm:text-xs">Pickup Fee</span>
                  <p className={`font-bold mt-0.5 text-xs sm:text-sm ${
                    bookingData.pickupFeePaid ? "text-[#12B76A]" : "text-amber-700"
                  }`}>
                    {bookingData.pickupFeePaid
                      ? `PAID ${formatINR(bookingData.pickupFee)} ✓`
                      : `UNPAID (${formatINR(bookingData.pickupFee)})`}
                  </p>
                </div>
                {!bookingData.pickupFeePaid && bookingData.status !== "CANCELLED" && (
                  <button
                    type="button"
                    onClick={() => handleInitiatePayment("PICKUP_FEE")}
                    disabled={generatingPayment}
                    className="mt-2 text-[10px] font-bold text-[#155EEF] hover:underline flex items-center gap-1"
                  >
                    <span>Pay ₹{bookingData.pickupFee} Online</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Above 20 KM Store Visit Notice */}
            {bookingData.distanceKm > 20 && (
              <div className="p-5 bg-amber-50 border-2 border-amber-300 rounded-2xl space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#F79009] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-black text-amber-950 text-sm">
                      Distance Exceeds 20 KM Coverage Limit ({bookingData.distanceKm} KM)
                    </h4>
                    <p className="text-xs text-amber-900 mt-1 leading-relaxed">
                      Our doorstep pickup and delivery service is strictly available only within 20 KM of Mustafa Mobile. Since your device was registered beyond 20 KM, please visit our physical shop in Tiruchirappalli to drop off or collect your device.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 bg-white rounded-xl border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">Mustafa Mobile Physical Store</p>
                    <p className="text-slate-500 text-[11px] mt-0.5">
                      No. 5, Maraimalai Adigal Street, Near PKM Sports, Subramaniyapuram, Sangillyandapuram, Tiruchirappalli - 620020
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href="https://maps.app.goo.gl/b7Yb9sz7X8rMwiSX6"
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-2 rounded-xl bg-[#155EEF] hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Get Directions</span>
                    </a>
                    <a
                      href="tel:+916380166056"
                      className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-xs transition-colors"
                    >
                      Call Shop
                    </a>
                  </div>
                </div>
              </div>
            )}

            {/* Reported Problem */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-1">
              <span className="font-bold text-[#344054]">Problem Reported by Customer:</span>
              <p className="text-[#667085] leading-relaxed">
                {bookingData.problemDescription}
              </p>
            </div>

            {/* REPAIR QUOTATION SECTION (APPROVAL / REJECTION) */}
            {bookingData.quotation && (
              <div className="p-6 bg-[#eff4ff]/60 rounded-2xl border border-[#d1e0ff] space-y-4">
                <div className="flex items-center justify-between border-b border-[#d1e0ff] pb-3">
                  <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-[#155EEF]" />
                    <h3 className="font-black text-[#101828] text-sm">
                      Official Repair Quotation
                    </h3>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                      bookingData.quotation.isApproved === true
                        ? "bg-[#edfcf2] text-[#12B76A]"
                        : bookingData.quotation.isApproved === false
                        ? "bg-red-100 text-red-800"
                        : "bg-amber-100 text-amber-800 animate-pulse"
                    }`}
                  >
                    {bookingData.quotation.isApproved === true
                      ? "Approved by You"
                      : bookingData.quotation.isApproved === false
                      ? "Declined by You"
                      : "Awaiting Your Approval"}
                  </span>
                </div>

                <div className="space-y-2 divide-y divide-blue-100 text-xs">
                  {bookingData.quotation.items.map((item: any) => (
                    <div key={item.id} className="pt-2 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-[#101828]">{item.description}</span>
                        <span className="text-[10px] text-[#667085] ml-2">({item.itemType})</span>
                      </div>
                      <span className="font-bold text-[#101828]">{formatINR(item.total)}</span>
                    </div>
                  ))}

                  <div className="pt-3 flex items-center justify-between font-black text-[#101828] text-sm">
                    <span>Total Repair Estimate</span>
                    <span className="text-lg text-[#155EEF]">
                      {formatINR(bookingData.quotation.totalAmount)}
                    </span>
                  </div>
                </div>

                {/* Quotation Approved Payment Status / Online Payment Option */}
                {bookingData.quotation.isApproved === true && (() => {
                  const repairPayment = bookingData.payments?.find(
                    (p: any) => p.paymentType === "REPAIR_QUOTATION" && p.status === "SUCCESS"
                  );
                  if (repairPayment) {
                    return (
                      <div className="pt-3 border-t border-[#d1e0ff] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-emerald-50/80 p-3.5 rounded-xl border border-emerald-200">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                            <CheckCircle2 className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-emerald-950 block">Repair Payment Completed Online</span>
                            <span className="text-[11px] text-emerald-700">
                              {formatINR(bookingData.quotation.totalAmount)} verified via {repairPayment.method || "UPI"} • Ref: {repairPayment.gatewayPaymentId || repairPayment.paymentNumber}
                            </span>
                          </div>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black uppercase">
                          PAID ✓
                        </span>
                      </div>
                    );
                  }
                  return (
                    <div className="pt-3 border-t border-[#d1e0ff] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-blue-50/70 p-3.5 rounded-xl border border-blue-200">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#101828]">
                            Repair Amount Due: {formatINR(bookingData.quotation.totalAmount)}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                            PAYMENT DUE
                          </span>
                        </div>
                        <p className="text-[11px] text-[#667085] mt-0.5">
                          Pay online now with UPI / GPay / Card, or pay upon doorstep device delivery.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleInitiatePayment("REPAIR_QUOTATION")}
                        disabled={generatingPayment}
                        className="px-4 py-2.5 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-all active:scale-95 shrink-0"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Pay {formatINR(bookingData.quotation.totalAmount)} Online</span>
                      </button>
                    </div>
                  );
                })()}

                {/* If Awaiting Approval: Provide Clear Approve / Reject Actions */}
                {bookingData.quotation.isApproved === null && (
                  <div className="pt-3 border-t border-[#d1e0ff] space-y-3">
                    <input
                      type="text"
                      placeholder="Optional notes or questions for our technician..."
                      value={decisionNotes}
                      onChange={(e) => setDecisionNotes(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-[#101828]"
                    />
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => handleQuotationDecision(true)}
                        disabled={submittingDecision}
                        className="flex-1 py-3 bg-[#12B76A] hover:bg-[#027A48] text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Approve Repair & Pay Online</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleQuotationDecision(false)}
                        disabled={submittingDecision}
                        className="px-5 py-3 bg-white border border-slate-300 hover:bg-red-50 hover:text-red-600 text-[#344054] rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Decline Repair</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Chronological Status Audit Trail */}
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <h3 className="font-bold text-[#101828] text-sm flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#155EEF]" />
                <span>Audit Trail & Activity Log</span>
              </h3>

              <div className="space-y-3 relative pl-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {bookingData.statusHistory?.map((h: any) => (
                  <div key={h.id} className="relative space-y-0.5 text-xs">
                    <div className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-[#155EEF] ring-4 ring-white" />
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#101828]">{h.title}</span>
                      <span className="text-[10px] text-[#667085]">
                        {formatDate(h.createdAt)}
                      </span>
                    </div>
                    {h.comment && <p className="text-[#667085]">{h.comment}</p>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= PRODUCT ORDER RESULTS ================= */}
      {orderData && (() => {
        const isCancellable = [
          "PENDING_PAYMENT",
          "PAYMENT_COMPLETED",
          "ORDER_CONFIRMED",
          "PROCESSING",
          "PACKED",
          "READY_FOR_PICKUP",
        ].includes(orderData.status);
        const paidPayment = (orderData.payments || []).find(
          (p: any) => p.status === "SUCCESS" || p.status === "REFUNDED"
        );
        const refundRecord =
          orderData.refunds?.[0] ||
          (orderData.payments || []).flatMap((p: any) => p.refunds || [])?.[0];

        return (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-100 gap-4">
              <div>
                <span className="text-xs font-bold text-[#667085] uppercase tracking-wider">
                  Product Purchase Order
                </span>
                <h2 className="text-2xl font-black text-[#101828] mt-0.5">
                  {orderData.orderNumber}
                </h2>
                <p className="text-xs text-[#667085]">Ordered on {formatDate(orderData.createdAt)}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-4 py-2 rounded-xl font-bold text-xs uppercase tracking-wide border ${
                    orderData.status === "PAYMENT_COMPLETED" || orderData.status === "REFUND_INITIATED"
                      ? "bg-amber-50 text-amber-800 border-amber-200"
                      : orderData.status === "CANCELLED"
                      ? "bg-red-50 text-red-700 border-red-200"
                      : orderData.status === "REFUNDED" || orderData.status === "DELIVERED" || orderData.status === "ORDER_CONFIRMED"
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-[#eff4ff] text-[#155EEF] border-[#d1e0ff]"
                  }`}
                >
                  {orderData.status === "PAYMENT_COMPLETED"
                    ? "AWAITING ADMIN CALL"
                    : orderData.status === "REFUND_INITIATED"
                    ? "REFUND IN PROGRESS"
                    : orderData.status.replace(/_/g, " ")}
                </span>

                {isCancellable && (
                  <button
                    type="button"
                    onClick={() => {
                      const defaultUpi =
                        paidPayment?.customerUpiId ||
                        (orderData.customer?.phone
                          ? `${orderData.customer.phone.replace(/\D/g, "")}@upi`
                          : "");
                      setCancelOrderUpi(defaultUpi);
                      setCancelOrderOpen(true);
                    }}
                    className="px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs flex items-center gap-1.5"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel Order</span>
                  </button>
                )}
              </div>
            </div>

            {orderData.status === "PAYMENT_COMPLETED" && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3 text-xs text-amber-950">
                <Phone className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Awaiting Admin Confirmation Call</p>
                  <p className="mt-0.5 text-amber-900">
                    Your payment is verified. Admin will call <strong>+91 {orderData.customer?.phone}</strong> to confirm delivery before placing your order.
                  </p>
                </div>
              </div>
            )}

            {orderData.status === "ORDER_CONFIRMED" && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-3 text-xs text-emerald-950">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Order Confirmed &amp; Placed ✓</p>
                  <p className="mt-0.5 text-emerald-900">
                    Admin confirmed your order after call. Your items are being prepared for {orderData.deliveryType === "STORE_PICKUP" ? "in-store pickup" : "doorstep delivery"}.
                  </p>
                </div>
              </div>
            )}

            {orderData.status === "REFUND_INITIATED" && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl space-y-1.5 text-xs text-blue-950">
                <p className="font-bold">Order Cancelled • Refund Returning in 2–3 Working Days</p>
                <p>
                  Amount: <strong>{formatINR(orderData.totalAmount)}</strong> • UPI:{" "}
                  <strong className="font-mono">{refundRecord?.customerUpiId || paidPayment?.customerUpiId || `${orderData.customer?.phone}@upi`}</strong>
                </p>
                {refundRecord?.reason && (
                  <p className="text-[11px] text-blue-800">Reason: {refundRecord.reason}</p>
                )}
              </div>
            )}

            {orderData.status === "REFUNDED" && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-1.5 text-xs text-emerald-950">
                <p className="font-bold">Order Refund Completed ✓</p>
                <p>
                  <strong>{formatINR(refundRecord?.amount || orderData.totalAmount)}</strong> returned to{" "}
                  <strong className="font-mono">{refundRecord?.customerUpiId || `${orderData.customer?.phone}@upi`}</strong>
                  {refundRecord?.gatewayRefundId ? ` • Ref: ${refundRecord.gatewayRefundId}` : ""}.
                </p>
              </div>
            )}

            {orderData.status === "CANCELLED" && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-900">
                <p className="font-bold">Order Cancelled</p>
                {orderData.notes && <p className="mt-0.5">{orderData.notes}</p>}
              </div>
            )}

            <div className="space-y-2 divide-y divide-slate-100 text-xs">
              {orderData.items?.map((it: any) => (
                <div key={it.id} className="pt-2 flex justify-between">
                  <div>
                    <span className="font-bold text-[#101828]">{it.productName}</span>
                    <span className="text-[#667085] ml-2">Qty: {it.quantity}</span>
                  </div>
                  <span className="font-bold text-[#101828]">{formatINR(it.total)}</span>
                </div>
              ))}

              <div className="pt-2 flex justify-between text-[#667085]">
                <span>Subtotal</span>
                <span className="font-bold text-[#101828]">{formatINR(orderData.subtotal)}</span>
              </div>
              {orderData.discount > 0 && (
                <div className="pt-2 flex justify-between text-emerald-700 font-semibold">
                  <span>Coupon Discount</span>
                  <span>-{formatINR(orderData.discount)}</span>
                </div>
              )}
              <div className="pt-2 flex justify-between text-[#667085]">
                <span>Delivery Charge</span>
                <span className="font-bold text-[#101828]">
                  {orderData.deliveryFee > 0 ? formatINR(orderData.deliveryFee) : "FREE"}
                </span>
              </div>
              <div className="pt-3 flex justify-between font-black text-[#101828] text-sm">
                <span>Total Amount</span>
                <span>{formatINR(orderData.totalAmount)}</span>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Cancel Order Modal on Track Page */}
      {cancelOrderOpen && orderData && (
        <div className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-md p-5 sm:p-6 space-y-4 shadow-2xl border border-slate-200 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-[#101828]">
                  Cancel Order #{orderData.orderNumber}
                </h3>
                <p className="text-xs text-[#667085]">
                  Amount: {formatINR(orderData.totalAmount)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCancelOrderOpen(false)}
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

              {(orderData.payments || []).some((p: any) => p.status === "SUCCESS") && (
                <div>
                  <label className="block font-bold text-[#344054] mb-1">
                    UPI ID for Refund ({formatINR(orderData.totalAmount)})
                  </label>
                  <input
                    type="text"
                    value={cancelOrderUpi}
                    onChange={(e) => setCancelOrderUpi(e.target.value)}
                    placeholder="e.g. 9876543210@upi"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm sm:text-xs text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#155EEF]"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setCancelOrderOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs"
              >
                Keep Order
              </button>
              <button
                type="button"
                disabled={cancellingOrder}
                onClick={handleCancelOrder}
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

      {/* Verified Embedded Payment Modal for Quotation / Pickup online payment */}
      {isPaymentModalOpen && paymentOrder && (
        <PaymentModal
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
          orderData={{
            amount: paymentOrder.amount,
            paymentType: paymentOrder.paymentType || "REPAIR_QUOTATION",
            gatewayOrderId: paymentOrder.gatewayOrderId,
            bookingNumber: bookingData?.bookingNumber,
            title:
              paymentOrder.paymentType === "PICKUP_FEE"
                ? "Doorstep Pickup Fee Payment"
                : "Approved Repair Quotation Payment",
            customerPhone: bookingData?.customer?.phone,
            customerName: bookingData?.customer?.name,
            customerUpiId: bookingData?.customerUpiId,
            businessUpiId: paymentOrder.businessUpiId,
            bankName: paymentOrder.bankName,
            bankAccountName: paymentOrder.bankAccountName,
          }}
          onSuccess={() => {
            setIsPaymentModalOpen(false);
            alert("Payment verified successfully! Status has been updated.");
            handleTrack();
          }}
        />
      )}
    </div>
  );
}
