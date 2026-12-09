"use client";

import React, { useState, useEffect } from "react";
import { formatINR, formatDate } from "@/lib/utils";
import {
  Truck,
  MapPin,
  Phone,
  CheckCircle2,
  Clock,
  Loader2,
  ExternalLink,
  Navigation,
  Send,
  CalendarCheck,
  ShieldCheck,
  Sparkles,
  X,
  AlertTriangle,
  IndianRupee,
  Copy,
  Smartphone,
} from "lucide-react";

const REJECTION_REASONS = [
  "Customer requested cancellation on call",
  "Customer unreachable / No answer on call",
  "Exceeds 20 KM Coverage Limit (Shop visit required)",
  "Defective Motherboard / Device Beyond Repair",
  "Spare Parts Unavailable for this Model",
  "Other Reason",
];

export default function AdminPickupDeliveryPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<"ALL" | "PICKUP" | "DELIVERY">("ALL");
  const [selectedMapBooking, setSelectedMapBooking] = useState<any>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Rejection state
  const [rejectionBooking, setRejectionBooking] = useState<any>(null);
  const [selectedReason, setSelectedReason] = useState(REJECTION_REASONS[0]);
  const [rejectionNotes, setRejectionNotes] = useState("");
  const [refundChoice, setRefundChoice] = useState<"SCHEDULE" | "INSTANT">("SCHEDULE");
  const [instantRefundRef, setInstantRefundRef] = useState("");
  const [submittingRejection, setSubmittingRejection] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const resolveCustomerUpi = (b: any) => {
    if (!b) return "";
    const pickupPmt = (b.payments || []).find(
      (p: any) => p.paymentType === "PICKUP_FEE" || p.amount === b.pickupFee
    );
    return (
      b.customerUpiId ||
      pickupPmt?.customerUpiId ||
      (pickupPmt?.metadata as any)?.customerUpiId ||
      (b.customer?.phone ? `${b.customer.phone.replace(/\D/g, "")}@upi` : "")
    );
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/bookings");
      const data = await res.json();
      const all: any[] = data.bookings || [];
      setBookings(all);
      if (all.length > 0 && !selectedMapBooking) {
        setSelectedMapBooking(all[0]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpdateStatus = async (bookingId: string, newStatus: string, comment: string) => {
    setUpdatingId(bookingId);
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus,
          historyComment: comment,
        }),
      });
      if (res.ok) {
        await loadData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmRejection = async () => {
    if (!rejectionBooking) return;
    setSubmittingRejection(true);
    try {
      const reasonText = `${selectedReason}${rejectionNotes.trim() ? ` - ${rejectionNotes.trim()}` : ""}`;
      const res = await fetch(`/api/bookings/${rejectionBooking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "CANCELLED",
          historyTitle: "Pickup Request Rejected by Admin",
          historyComment: reasonText,
          inspectionNotes: `Rejected by Admin: ${reasonText}`,
          refundImmediate: refundChoice === "INSTANT",
          refundRefId: instantRefundRef.trim() || undefined,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to reject pickup request.");
      }

      setRejectionBooking(null);
      setRejectionNotes("");
      setRefundChoice("SCHEDULE");
      setInstantRefundRef("");
      await loadData();
    } catch (e: any) {
      alert(e.message || "Failed to reject pickup.");
    } finally {
      setSubmittingRejection(false);
    }
  };

  // Filter between Pickup queues vs Delivery queues
  const filtered = bookings.filter((b) => {
    const isPickupPhase = [
      "PAYMENT_COMPLETED",
      "PICKUP_REQUESTED",
      "PICKUP_ASSIGNED",
      "PICKUP_SCHEDULED",
      "DEVICE_PICKED_UP",
    ].includes(b.status);

    const isDeliveryPhase = [
      "REPAIR_COMPLETED",
      "READY_FOR_DELIVERY",
      "DELIVERY_ASSIGNED",
      "OUT_FOR_DELIVERY",
      "DELIVERED",
    ].includes(b.status);

    if (filterType === "PICKUP") return isPickupPhase;
    if (filterType === "DELIVERY") return isDeliveryPhase;
    return isPickupPhase || isDeliveryPhase;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-[#F79009] font-bold text-xs uppercase tracking-wider mb-1 border border-amber-200">
            <Sparkles className="w-3.5 h-3.5" />
            Step 2: Pickup Dispatch (Make Pickup)
          </div>
          <h1 className="text-2xl font-black text-[#101828] tracking-tight">
            Doorstep Device Collection Console
          </h1>
          <p className="text-xs text-[#667085]">
            Owner doorstep pickup management within 20 KM. Collect smartphones from customer addresses and safely transport to Mustafa Mobile workshop.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilterType("ALL")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              filterType === "ALL"
                ? "bg-[#155EEF] text-white shadow-xs"
                : "bg-white text-[#344054] border border-slate-200 hover:bg-slate-50"
            }`}
          >
            All Dispatch
          </button>
          <button
            onClick={() => setFilterType("PICKUP")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              filterType === "PICKUP"
                ? "bg-[#155EEF] text-white shadow-xs"
                : "bg-white text-[#344054] border border-slate-200 hover:bg-slate-50"
            }`}
          >
            Pickups Only
          </button>
          <button
            onClick={() => setFilterType("DELIVERY")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              filterType === "DELIVERY"
                ? "bg-[#155EEF] text-white shadow-xs"
                : "bg-white text-[#344054] border border-slate-200 hover:bg-slate-50"
            }`}
          >
            Deliveries Only
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Operations Queue (8 Cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          {loading ? (
            <div className="py-20 text-center text-[#667085]">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#155EEF]" />
              <p className="text-xs mt-2">Loading Dispatch Queue...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-20 text-center text-[#667085] space-y-2">
              <Truck className="w-10 h-10 mx-auto text-slate-300" />
              <p className="font-bold text-sm text-[#101828]">Queue is Clean</p>
              <p className="text-xs">No pending pickups or deliveries in this filter view.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtered.map((b) => {
                const isSelected = selectedMapBooking?.id === b.id;
                return (
                  <div
                    key={b.id}
                    onClick={() => setSelectedMapBooking(b)}
                    className={`p-5 space-y-3 cursor-pointer transition-colors ${
                      isSelected ? "bg-[#eff4ff]/30" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-mono font-bold text-xs text-[#101828]">
                          {b.bookingNumber}
                        </span>
                        <h4 className="font-bold text-sm text-[#101828] mt-0.5">
                          {b.customer?.name}
                        </h4>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[11px] text-[#667085]">{b.customer?.phone}</span>
                          {b.phoneVerified ? (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-full">
                              ✓ Verified
                            </span>
                          ) : (
                            <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded-full">
                              ⚠ Unverified
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-1 rounded-md text-[10px] font-bold ${
                            b.status === "PICKUP_REQUESTED"
                              ? "bg-amber-100 text-amber-800 border border-amber-200 animate-pulse"
                              : "bg-[#eff4ff] text-[#155EEF]"
                          }`}
                        >
                          {b.status === "PICKUP_REQUESTED"
                            ? "CALL & CONFIRM PICKUP"
                            : b.status.replace(/_/g, " ")}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            b.pickupFeePaid ? "bg-[#edfcf2] text-[#12B76A]" : "bg-amber-50 text-[#F79009]"
                          }`}
                        >
                          {b.pickupFeePaid ? "Paid" : "Fee Pending"}
                        </span>
                      </div>
                    </div>

                    {/* Address & Distance Details */}
                    <div className="p-3 bg-[#f8fafc] rounded-xl border border-slate-200 text-xs text-[#344054] space-y-1">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#155EEF] shrink-0 mt-0.5" />
                        <span className="font-medium text-[#101828]">
                          {b.address?.doorNo}, {b.address?.area}, {b.address?.city} - {b.address?.pincode}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#667085] pt-1 border-t border-slate-200">
                        <span className="font-bold text-[#155EEF]">Distance: {b.distanceKm} KM</span>
                        <span>Date: {formatDate(b.createdAt)}</span>
                      </div>
                    </div>

                    {/* 1-Click Status Actions for Master Admin (Mobile Touch Optimized) */}
                    <div className="space-y-2 pt-1 text-xs">
                      {/* Navigation & Call shortcuts (Side by side on mobile) */}
                      <div className="flex items-center gap-2">
                        <a
                          href={`https://maps.google.com/maps?daddr=${b.address?.latitude || 10.7868},${b.address?.longitude || 78.7003}`}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="flex-1 py-2 px-3 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#155EEF] font-bold text-xs flex items-center justify-center gap-1.5 border border-blue-200 active:scale-95 transition-all"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>Google Maps ↗</span>
                        </a>

                        <a
                          href={`tel:${b.customer?.phone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="flex-1 py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#12B76A] font-bold text-xs flex items-center justify-center gap-1.5 border border-emerald-200 active:scale-95 transition-all"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Call Customer</span>
                        </a>
                      </div>

                      {/* Primary Lifecycle Action Buttons */}
                      <div className="space-y-2">
                        {/* New Pickup Request: Admin calls user first, then Accepts or Rejects */}
                        {["PENDING_PAYMENT", "PAYMENT_COMPLETED", "PICKUP_REQUESTED"].includes(b.status) && (
                          <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200 space-y-2">
                            <p className="text-[11px] font-bold text-amber-900 flex items-center gap-1.5">
                              <Phone className="w-3.5 h-3.5 text-amber-700" />
                              <span>Step 1: Call customer (+91 {b.customer?.phone}) to confirm, then Accept or Reject</span>
                            </p>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                disabled={updatingId === b.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleUpdateStatus(
                                    b.id,
                                    "PICKUP_ASSIGNED",
                                    `Admin called +91 ${b.customer?.phone} and accepted doorstep pickup.`
                                  );
                                }}
                                className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-xs shadow-xs flex items-center justify-center gap-1.5"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>Accept Pickup</span>
                              </button>
                              <button
                                type="button"
                                disabled={updatingId === b.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setRejectionBooking(b);
                                  setSelectedReason(
                                    b.distanceKm > 20
                                      ? REJECTION_REASONS[2]
                                      : REJECTION_REASONS[0]
                                  );
                                }}
                                className="py-2.5 px-3 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 active:bg-red-200 text-red-700 font-bold text-xs shadow-xs flex items-center justify-center gap-1.5"
                              >
                                <X className="w-4 h-4" />
                                <span>Reject Pickup</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {["PICKUP_ASSIGNED", "PICKUP_SCHEDULED"].includes(b.status) && (
                          <button
                            type="button"
                            disabled={updatingId === b.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUpdateStatus(b.id, "DEVICE_PICKED_UP", "Device collected from customer address.");
                            }}
                            className="w-full py-2.5 px-3 rounded-xl bg-amber-500 active:bg-amber-600 text-white font-bold text-xs shadow-xs flex items-center justify-center gap-1.5"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>I Have Picked Up Device (Collected)</span>
                          </button>
                        )}

                        {b.status === "DEVICE_PICKED_UP" && (
                          <button
                            type="button"
                            disabled={updatingId === b.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUpdateStatus(b.id, "RECEIVED_AT_SHOP", "Device reached shop and ready for inspection.");
                            }}
                            className="w-full py-2.5 px-3 rounded-xl bg-purple-600 active:bg-purple-700 text-white font-bold text-xs shadow-xs flex items-center justify-center gap-1.5"
                          >
                            <MapPin className="w-4 h-4" />
                            <span>Device Reached Shop Workbench</span>
                          </button>
                        )}

                        {b.status === "RECEIVED_AT_SHOP" && (
                          <a
                            href={`/admin/repairs?bookingId=${b.id}`}
                            className="w-full py-2.5 px-3 rounded-xl bg-[#eff4ff] text-[#155EEF] font-bold text-xs flex items-center justify-center gap-1.5 border border-[#d1e0ff]"
                          >
                            <Sparkles className="w-4 h-4" />
                            <span>Open in Repair Workbench ↗</span>
                          </a>
                        )}

                        {/* Reject Pickup Button for already-scheduled requests before collection */}
                        {["PICKUP_ASSIGNED", "PICKUP_SCHEDULED"].includes(b.status) && (
                          <button
                            type="button"
                            disabled={updatingId === b.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setRejectionBooking(b);
                              setSelectedReason(
                                b.distanceKm > 20
                                  ? REJECTION_REASONS[2]
                                  : REJECTION_REASONS[0]
                              );
                            }}
                            className="w-full py-2 px-3 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 active:bg-red-200 text-red-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject / Cancel Pickup</span>
                          </button>
                        )}

                        {/* Deliveries */}
                        {["REPAIR_COMPLETED", "READY_FOR_DELIVERY"].includes(b.status) && (
                          <button
                            type="button"
                            disabled={updatingId === b.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUpdateStatus(b.id, "OUT_FOR_DELIVERY", "Dispatched for return delivery to customer.");
                            }}
                            className="w-full py-2.5 px-3 rounded-xl bg-[#155EEF] active:bg-[#0040C1] text-white font-bold text-xs shadow-xs flex items-center justify-center gap-1.5"
                          >
                            <Truck className="w-4 h-4" />
                            <span>Take Out for Delivery</span>
                          </button>
                        )}

                        {b.status === "OUT_FOR_DELIVERY" && (
                          <button
                            type="button"
                            disabled={updatingId === b.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUpdateStatus(b.id, "DELIVERED", "Delivered safely to customer.");
                            }}
                            className="w-full py-2.5 px-3 rounded-xl bg-[#12B76A] active:bg-[#027A48] text-white font-bold text-xs shadow-xs flex items-center justify-center gap-1.5"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Delivered Safely to Customer ✓</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Side: Map & Direct Navigation Preview (Desktop only, mobile has direct 1-tap buttons) */}
        <div className="hidden lg:block lg:col-span-5 space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs space-y-4 sticky top-20">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-sm text-[#101828]">Customer Location</h3>
                <p className="text-xs text-[#667085]">
                  {selectedMapBooking
                    ? `${selectedMapBooking.customer?.name} (${selectedMapBooking.distanceKm} KM)`
                    : "Select a booking to view map"}
                </p>
              </div>

              {selectedMapBooking && (
                <a
                  href={`https://maps.google.com/maps?daddr=${selectedMapBooking.address?.latitude || 10.7868},${selectedMapBooking.address?.longitude || 78.7003}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs flex items-center gap-1.5 shadow-xs"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Google Maps Directions ↗</span>
                </a>
              )}
            </div>

            {/* Embedded Live Map Preview */}
            <div className="h-64 sm:h-72 rounded-xl overflow-hidden border border-slate-200 relative bg-slate-100">
              <iframe
                title="Customer Location on Google Maps"
                src={`https://maps.google.com/maps?q=${
                  selectedMapBooking?.address?.latitude || 10.7868911
                },${selectedMapBooking?.address?.longitude || 78.7003777}&z=14&output=embed`}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen={false}
                loading="lazy"
              ></iframe>
            </div>

            {selectedMapBooking && (
              <div className="p-3.5 bg-[#f8fafc] rounded-xl border border-slate-200 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#101828]">{selectedMapBooking.brand} {selectedMapBooking.model}</span>
                  <span className="text-[#155EEF] font-bold">{selectedMapBooking.distanceKm} KM away</span>
                </div>
                <p className="text-[#667085]">
                  {selectedMapBooking.address?.doorNo}, {selectedMapBooking.address?.area}, {selectedMapBooking.address?.city}
                </p>
                <div className="pt-1.5 border-t border-slate-200 flex items-center justify-between text-[11px]">
                  <span className="text-[#667085]">Pickup Status:</span>
                  <span className="font-bold text-[#101828]">{selectedMapBooking.status.replace(/_/g, " ")}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ================= REJECTION & CANCELLATION MODAL ================= */}
      {rejectionBooking && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-red-200 animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-red-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-black text-base leading-tight">Reject Pickup Request</h3>
                  <p className="text-xs text-red-100">
                    Booking #{rejectionBooking.bookingNumber} • {rejectionBooking.brand} {rejectionBooking.model}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRejectionBooking(null)}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 text-xs">
              {/* Highlight if > 20 KM */}
              {rejectionBooking.distanceKm > 20 && (
                <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    Pickup address is <strong>{rejectionBooking.distanceKm} KM</strong> away (exceeds Mustafa Mobile 20 KM doorstep coverage limit).
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#101828] mb-1.5">
                  Select Rejection Reason:
                </label>
                <div className="space-y-1.5">
                  {REJECTION_REASONS.map((r) => (
                    <label
                      key={r}
                      className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition-all ${
                        selectedReason === r
                          ? "bg-red-50/70 border-red-300 text-red-950 font-bold"
                          : "bg-white border-slate-200 text-[#344054] hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="pickupRejectionReason"
                        checked={selectedReason === r}
                        onChange={() => setSelectedReason(r)}
                        className="text-red-600 focus:ring-red-500"
                      />
                      <span>{r}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#101828] mb-1.5">
                  Additional Notes (Visible on tracking page for customer):
                </label>
                <textarea
                  rows={2}
                  value={rejectionNotes}
                  onChange={(e) => setRejectionNotes(e.target.value)}
                  placeholder="e.g. Please bring device directly to our shop at No. 5 Maraimalai Adigal St, Trichy."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500 text-xs text-[#101828]"
                />
              </div>

              {/* Pickup Fee Refund Notice & Choice */}
              {rejectionBooking.pickupFeePaid && (
                <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-2xl space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-blue-950 flex items-center gap-1.5 text-xs">
                      <IndianRupee className="w-4 h-4 text-[#155EEF]" />
                      <span>Customer Paid Pickup Fee: {formatINR(rejectionBooking.pickupFee)}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#155EEF] text-white">
                      Online Payment Received
                    </span>
                  </div>

                  {/* Customer UPI fetched */}
                  {(() => {
                    const upi = resolveCustomerUpi(rejectionBooking);
                    return (
                      <div className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-blue-200">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-500 block">
                            Customer Paid Via UPI ID:
                          </span>
                          <span className="font-mono font-bold text-slate-900 text-xs">
                            {upi || "Recorded upon payment"}
                          </span>
                        </div>
                        {upi && (
                          <button
                            type="button"
                            onClick={() => {
                              if (typeof navigator !== "undefined" && navigator.clipboard) {
                                navigator.clipboard.writeText(upi);
                                setCopiedUpi(true);
                                setTimeout(() => setCopiedUpi(false), 2000);
                              }
                            }}
                            className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-[#155EEF] rounded-lg font-bold text-[11px] flex items-center gap-1 transition-colors"
                          >
                            <Copy className="w-3 h-3" />
                            <span>{copiedUpi ? "Copied!" : "Copy UPI"}</span>
                          </button>
                        )}
                      </div>
                    );
                  })()}
                  <div className="space-y-1.5 text-xs">
                    <label
                      className={`flex items-start gap-2 p-2.5 rounded-xl border cursor-pointer transition-all ${
                        refundChoice === "SCHEDULE"
                          ? "bg-white border-[#155EEF] shadow-xs"
                          : "bg-white/60 border-slate-200"
                      }`}
                    >
                      <input
                        type="radio"
                        name="pickupRefundAction"
                        checked={refundChoice === "SCHEDULE"}
                        onChange={() => setRefundChoice("SCHEDULE")}
                        className="mt-0.5 text-[#155EEF] focus:ring-[#155EEF]"
                      />
                      <div>
                        <p className="font-bold text-[#101828]">Schedule Return in 2 - 3 Working Days (Recommended)</p>
                        <p className="text-[11px] text-[#667085] mt-0.5">
                          Customer tracking page will show: <em>"Pickup fee of {formatINR(rejectionBooking.pickupFee)} will be returned within 2 - 3 working days"</em>.
                        </p>
                      </div>
                    </label>

                    <label
                      className={`flex items-start gap-2 p-2.5 rounded-xl border cursor-pointer transition-all ${
                        refundChoice === "INSTANT"
                          ? "bg-white border-[#155EEF] shadow-xs"
                          : "bg-white/60 border-slate-200"
                      }`}
                    >
                      <input
                        type="radio"
                        name="pickupRefundAction"
                        checked={refundChoice === "INSTANT"}
                        onChange={() => setRefundChoice("INSTANT")}
                        className="mt-0.5 text-[#155EEF] focus:ring-[#155EEF]"
                      />
                      <div>
                        <p className="font-bold text-[#101828]">Immediate Payback (Already Returned / Sending Now)</p>
                        <p className="text-[11px] text-[#667085] mt-0.5">
                          Mark as refunded immediately with a reference or UPI transaction number.
                        </p>
                      </div>
                    </label>

                    {refundChoice === "INSTANT" && (
                      <div className="pt-1.5 pl-6">
                        <input
                          type="text"
                          value={instantRefundRef}
                          onChange={(e) => setInstantRefundRef(e.target.value)}
                          placeholder="UPI Reference / UTR / GPay Txn ID (e.g. UPI-987654)"
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs text-[#101828]"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={submittingRejection}
                  onClick={() => setRejectionBooking(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-[#344054] hover:bg-slate-50 font-bold text-xs"
                >
                  Keep Booking
                </button>
                <button
                  type="button"
                  disabled={submittingRejection}
                  onClick={handleConfirmRejection}
                  className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 disabled:opacity-50"
                >
                  {submittingRejection ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <X className="w-4 h-4" />
                  )}
                  <span>Confirm Rejection & Cancel Request</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
