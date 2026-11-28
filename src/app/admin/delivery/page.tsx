"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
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
  Search,
  Check,
} from "lucide-react";

export default function AdminDeliveryPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"ALL" | "READY" | "OUT" | "DELIVERED">("READY");
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedMapDelivery, setSelectedMapDelivery] = useState<any>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/bookings");
      const data = await res.json();
      const all: any[] = data.bookings || [];
      // Keep bookings that have completed repairs or are in delivery phases
      const deliveryBookings = all.filter((b) =>
        [
          "REPAIR_COMPLETED",
          "READY_FOR_DELIVERY",
          "DELIVERY_ASSIGNED",
          "OUT_FOR_DELIVERY",
          "DELIVERED",
        ].includes(b.status)
      );
      setBookings(deliveryBookings);
      if (deliveryBookings.length > 0 && !selectedMapDelivery) {
        setSelectedMapDelivery(deliveryBookings[0]);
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
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to update delivery status.");
      }
      await loadData();
    } catch (e: any) {
      alert(e.message || "Failed to update delivery status");
    } finally {
      setUpdatingId(null);
    }
  };

  // Filter based on active tab and search query
  const filtered = bookings.filter((b) => {
    const matchesSearch =
      !search ||
      b.bookingNumber?.toLowerCase().includes(search.toLowerCase()) ||
      b.customer?.name?.toLowerCase().includes(search.toLowerCase()) ||
      b.customer?.phone?.includes(search) ||
      b.model?.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    if (tab === "READY") {
      return ["REPAIR_COMPLETED", "READY_FOR_DELIVERY", "DELIVERY_ASSIGNED"].includes(b.status);
    }
    if (tab === "OUT") {
      return b.status === "OUT_FOR_DELIVERY";
    }
    if (tab === "DELIVERED") {
      return b.status === "DELIVERED";
    }
    return true;
  });

  const countReady = bookings.filter((b) =>
    ["REPAIR_COMPLETED", "READY_FOR_DELIVERY", "DELIVERY_ASSIGNED"].includes(b.status)
  ).length;
  const countOut = bookings.filter((b) => b.status === "OUT_FOR_DELIVERY").length;
  const countDelivered = bookings.filter((b) => b.status === "DELIVERED").length;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-[#12B76A] font-bold text-xs uppercase tracking-wider mb-1 border border-emerald-200">
            <Sparkles className="w-3.5 h-3.5" />
            Step 4: Return Delivery (Deliver Product Again)
          </div>
          <h1 className="text-2xl font-black text-[#101828] tracking-tight">
            Doorstep Return & Delivery Console
          </h1>
          <p className="text-xs text-[#667085]">
            Deliver repaired smartphones safely back to customers within 20 KM. Settle final repair payments and complete service orders.
          </p>
        </div>
      </div>

      {/* Tabs and Quick Counters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="bg-white p-1.5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center gap-1 overflow-x-auto text-xs font-semibold">
          {[
            { id: "READY", label: "Ready for Delivery", count: countReady },
            { id: "OUT", label: "Out for Delivery", count: countOut },
            { id: "DELIVERED", label: "Delivered & Settled", count: countDelivered },
            { id: "ALL", label: "All Returns", count: bookings.length },
          ].map((t) => {
            const isActive = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as any)}
                className={`px-3.5 py-2 rounded-xl flex items-center gap-2 whitespace-nowrap transition-all ${
                  isActive
                    ? "bg-[#155EEF] text-white font-bold shadow-xs"
                    : "text-[#344054] hover:bg-slate-50 hover:text-[#101828]"
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                    isActive ? "bg-white/20 text-white" : "bg-slate-100 text-[#667085]"
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <input
            type="text"
            placeholder="Search customer, phone, model..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-[#101828]"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
        </div>
      </div>

      {/* Two Column Layout: Deliveries Queue + Map Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Deliveries List (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          {loading ? (
            <div className="py-20 text-center text-[#667085]">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#155EEF]" />
              <p className="text-xs mt-2">Loading Delivery Queue...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-20 text-center text-[#667085] space-y-2">
              <Truck className="w-10 h-10 mx-auto text-slate-300" />
              <p className="font-bold text-sm text-[#101828]">No Deliveries in this Tab</p>
              <p className="text-xs">There are no completed smartphone repairs waiting for delivery here.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtered.map((b) => {
                const isSelected = selectedMapDelivery?.id === b.id;
                return (
                  <div
                    key={b.id}
                    onClick={() => setSelectedMapDelivery(b)}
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
                        <p className="text-xs text-[#667085]">
                          Device: <span className="font-semibold text-[#101828]">{b.brand} {b.model}</span> ({b.problemCategory})
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-1.5">
                        <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-[#eff4ff] text-[#155EEF]">
                          {b.status.replace(/_/g, " ")}
                        </span>
                        {b.quotation && (
                          <span className="text-[11px] font-mono font-bold text-[#101828]">
                            Bill: {formatINR(b.quotation.totalAmount)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Delivery Address & Distance */}
                    <div className="p-3 bg-[#f8fafc] rounded-xl border border-slate-200 text-xs text-[#344054] space-y-1">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#155EEF] shrink-0 mt-0.5" />
                        <span className="font-medium text-[#101828]">
                          {b.address?.doorNo}, {b.address?.area}, {b.address?.city} - {b.address?.pincode}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#667085] pt-1 border-t border-slate-200">
                        <span className="font-bold text-[#155EEF]">Delivery Distance: {b.distanceKm} KM</span>
                        <span>Repaired on {formatDate(b.updatedAt || b.createdAt)}</span>
                      </div>
                    </div>

                    {/* 1-Click Delivery Actions for Owner (Mobile Touch-Optimized) */}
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

                      {/* Primary Delivery Action Buttons */}
                      <div className="flex flex-wrap items-center gap-2">
                        {["REPAIR_COMPLETED", "READY_FOR_DELIVERY", "DELIVERY_ASSIGNED"].includes(b.status) && (
                          <button
                            type="button"
                            disabled={updatingId === b.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUpdateStatus(
                                b.id,
                                "OUT_FOR_DELIVERY",
                                "Mustafa dispatched repaired device for doorstep delivery to customer."
                              );
                            }}
                            className="w-full py-2.5 px-3 rounded-xl bg-[#155EEF] active:bg-[#0040C1] text-white font-bold text-xs shadow-xs flex items-center justify-center gap-1.5"
                          >
                            <Truck className="w-4 h-4" />
                            <span>Take Out for Doorstep Delivery</span>
                          </button>
                        )}

                        {b.status === "OUT_FOR_DELIVERY" && (
                          <button
                            type="button"
                            disabled={updatingId === b.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUpdateStatus(
                                b.id,
                                "DELIVERED",
                                "Repaired phone safely handed over to customer. Payment collected & settled."
                              );
                            }}
                            className="w-full py-2.5 px-3 rounded-xl bg-[#12B76A] active:bg-[#027A48] text-white font-bold text-xs shadow-xs flex items-center justify-center gap-1.5"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Handed Over & Mark Delivered ✓</span>
                          </button>
                        )}

                        {b.status === "DELIVERED" && (
                          <span className="w-full py-2 px-3 rounded-xl inline-flex items-center justify-center gap-1 text-xs font-bold text-[#12B76A] bg-[#edfcf2] border border-emerald-200">
                            <Check className="w-4 h-4" />
                            Delivered to Customer & Payment Settled
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Map Preview & Direct Route Navigation (Desktop only, mobile has direct 1-tap route buttons) */}
        <div className="hidden lg:block lg:col-span-5 space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs space-y-4 sticky top-20">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-sm text-[#101828]">Customer Doorstep Navigation</h3>
                <p className="text-xs text-[#667085]">
                  {selectedMapDelivery
                    ? `${selectedMapDelivery.customer?.name} (${selectedMapDelivery.distanceKm} KM)`
                    : "Select a delivery to view route"}
                </p>
              </div>

              {selectedMapDelivery && (
                <a
                  href={`https://maps.google.com/maps?daddr=${selectedMapDelivery.address?.latitude || 10.7868},${selectedMapDelivery.address?.longitude || 78.7003}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs flex items-center gap-1.5 shadow-xs"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Google Maps ↗</span>
                </a>
              )}
            </div>

            {selectedMapDelivery ? (
              <div className="space-y-3">
                <div className="aspect-video w-full rounded-xl overflow-hidden border border-slate-200 relative bg-slate-100">
                  <iframe
                    title="Customer Map Route"
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    loading="lazy"
                    allowFullScreen
                    src={`https://www.google.com/maps/embed/v1/place?key=AIzaSyDummyKeyReplaceable&q=${selectedMapDelivery.address?.latitude || 10.7868},${selectedMapDelivery.address?.longitude || 78.7003}&zoom=14`}
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = "none";
                    }}
                  />
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-4 bg-slate-900/10 backdrop-blur-xs text-center pointer-events-none">
                    <div className="p-3 bg-white/95 rounded-2xl shadow-lg border border-slate-200 pointer-events-auto">
                      <MapPin className="w-6 h-6 text-[#155EEF] mx-auto mb-1" />
                      <p className="font-bold text-xs text-[#101828]">
                        {selectedMapDelivery.customer?.name}
                      </p>
                      <p className="text-[11px] text-[#667085] mt-0.5">
                        {selectedMapDelivery.address?.area}, {selectedMapDelivery.address?.city}
                      </p>
                      <p className="text-xs font-bold text-[#155EEF] mt-1">
                        {selectedMapDelivery.distanceKm} KM from Mustafa Mobile Shop
                      </p>
                      <a
                        href={`https://maps.google.com/maps?daddr=${selectedMapDelivery.address?.latitude || 10.7868},${selectedMapDelivery.address?.longitude || 78.7003}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#155EEF] text-white font-bold text-xs shadow-xs hover:bg-[#0040C1]"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>Start Turn-by-Turn Navigation</span>
                      </a>
                    </div>
                  </div>
                </div>

                {/* Delivery Information Card */}
                <div className="p-4 bg-[#f8fafc] rounded-xl border border-slate-200 space-y-2 text-xs">
                  <span className="font-bold text-[10px] text-[#667085] uppercase tracking-wider block">
                    Delivery Summary
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-400">Customer Phone:</span>
                      <p className="font-bold text-[#101828]">{selectedMapDelivery.customer?.phone}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Device Repaired:</span>
                      <p className="font-bold text-[#101828]">
                        {selectedMapDelivery.brand} {selectedMapDelivery.model}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-400">Total Repair Bill:</span>
                      <p className="font-mono font-bold text-[#101828]">
                        {selectedMapDelivery.quotation?.totalAmount
                          ? formatINR(selectedMapDelivery.quotation.totalAmount)
                          : "Free / Warranty"}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-400">Current Status:</span>
                      <p className="font-bold text-[#155EEF]">
                        {selectedMapDelivery.status.replace(/_/g, " ")}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-[#667085] text-xs">
                Select a completed repair order from the left to view customer location & route.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
