"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { formatINR, formatDate } from "@/lib/utils";
import {
  Truck,
  MapPin,
  Phone,
  CheckCircle2,
  Navigation,
  Check,
} from "lucide-react";
import { AdminTitle, SearchField, FilterTabs, StatusChip, Loading, EmptyState } from "@/components/admin/ui";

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
      <AdminTitle title="Return delivery" sub="Return repaired phones within 20 KM, settle final payments and close orders." />

      <div className="space-y-3">
        <FilterTabs
          value={tab}
          onChange={(id) => setTab(id as any)}
          tabs={[
            { id: "READY", label: "Ready for Delivery", count: countReady },
            { id: "OUT", label: "Out for Delivery", count: countOut },
            { id: "DELIVERED", label: "Delivered & Settled", count: countDelivered },
            { id: "ALL", label: "All Returns", count: bookings.length },
          ].map((t) => ({ id: t.id, label: <>{t.label}<span className="tabular ml-1.5 text-slate-600">{t.count}</span></> }))}
        />
        <SearchField label="Search deliveries" placeholder="Customer, phone, model" value={search} onChange={setSearch} />
      </div>

      {/* Two Column Layout: Deliveries Queue + Map Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Deliveries List (7 cols) */}
        <div className="lg:col-span-7 min-w-0">
          {loading ? (
            <Loading text="Loading Delivery Queue..." />
          ) : filtered.length === 0 ? (
            <EmptyState title="No Deliveries in this Tab">There are no completed smartphone repairs waiting for delivery here.</EmptyState>
          ) : (
            <div className="divide-y divide-slate-300 border-t-2 border-navy-900">
              {filtered.map((b) => {
                const isSelected = selectedMapDelivery?.id === b.id;
                return (
                  <div
                    key={b.id}
                    onClick={() => setSelectedMapDelivery(b)}
                    className={`rise cursor-pointer space-y-3 py-4 transition-colors lg:px-3 ${
                      isSelected ? "lg:bg-primary-50" : "lg:hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold text-sm text-[#101828]">
                          {b.bookingNumber}
                        </span>
                        <h4 className="font-bold text-sm text-[#101828] mt-0.5">
                          {b.customer?.name}
                        </h4>
                        <p className="text-sm text-slate-600">
                          Device: <span className="font-semibold text-[#101828]">{b.brand} {b.model}</span> ({b.problemCategory})
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-1.5">
                        <StatusChip status={b.status} />
                        {b.quotation && (
                          <span className="text-xs font-mono font-bold text-[#101828]">
                            Bill: {formatINR(b.quotation.totalAmount)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Delivery Address & Distance */}
                    <div className="p-3 bg-[#f8fafc] rounded-xl border border-slate-200 text-sm text-[#344054] space-y-1">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#155EEF] shrink-0 mt-0.5" />
                        <span className="font-medium text-[#101828]">
                          {b.address?.doorNo}, {b.address?.area}, {b.address?.city} - {b.address?.pincode}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-600 pt-1 border-t border-slate-200">
                        <span className="font-bold text-[#155EEF]">Delivery Distance: {b.distanceKm} KM</span>
                        <span>Repaired on {formatDate(b.updatedAt || b.createdAt)}</span>
                      </div>
                    </div>

                    {/* 1-Click Delivery Actions for Owner (Mobile Touch-Optimized) */}
                    <div className="space-y-2 pt-1 text-sm">
                      {/* Navigation & Call shortcuts (Side by side on mobile) */}
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`https://maps.google.com/maps?daddr=${b.address?.latitude || 10.7868},${b.address?.longitude || 78.7003}`}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="adm-btn adm-btn-secondary flex-1"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>Google Maps ↗</span>
                        </a>

                        <a
                          href={`tel:${b.customer?.phone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="adm-btn adm-btn-secondary flex-1"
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
                            className="adm-btn adm-btn-primary w-full"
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
                            className="adm-btn adm-btn-success w-full"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Handed Over & Mark Delivered ✓</span>
                          </button>
                        )}

                        {b.status === "DELIVERED" && (
                          <span className="w-full py-2 px-3 rounded-xl inline-flex items-center justify-center gap-1 text-sm font-bold text-emerald-700 bg-[#edfcf2] border border-emerald-200">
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
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 space-y-4 sticky top-20">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-sm text-[#101828]">Customer Doorstep Navigation</h3>
                <p className="text-sm text-slate-600">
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
                  className="adm-btn adm-btn-primary"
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
                    src={`https://maps.google.com/maps?q=${selectedMapDelivery.address?.latitude || 10.7868},${selectedMapDelivery.address?.longitude || 78.7003}&z=14&output=embed`}
                  />
                </div>
                <div className="text-center">
                      <MapPin className="w-6 h-6 text-[#155EEF] mx-auto mb-1" />
                      <p className="font-bold text-sm text-[#101828]">
                        {selectedMapDelivery.customer?.name}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {selectedMapDelivery.address?.area}, {selectedMapDelivery.address?.city}
                      </p>
                      <p className="text-sm font-bold text-[#155EEF] mt-1">
                        {selectedMapDelivery.distanceKm} KM from Mustafa Mobile Shop
                      </p>
                      <a
                        href={`https://maps.google.com/maps?daddr=${selectedMapDelivery.address?.latitude || 10.7868},${selectedMapDelivery.address?.longitude || 78.7003}`}
                        target="_blank"
                        rel="noreferrer"
                        className="adm-btn adm-btn-primary mt-2.5 max-w-full whitespace-normal py-2 text-center"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>Start Turn-by-Turn Navigation</span>
                      </a>
                </div>

                {/* Delivery Information Card */}
                <div className="p-4 bg-[#f8fafc] rounded-xl border border-slate-200 space-y-2 text-sm">
                  <span className="font-bold text-xs text-slate-600  block">
                    Delivery Summary
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-slate-500">Customer Phone:</span>
                      <p className="font-bold text-[#101828]">{selectedMapDelivery.customer?.phone}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Device Repaired:</span>
                      <p className="font-bold text-[#101828]">
                        {selectedMapDelivery.brand} {selectedMapDelivery.model}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Total Repair Bill:</span>
                      <p className="font-mono font-bold text-[#101828]">
                        {selectedMapDelivery.quotation?.totalAmount
                          ? formatINR(selectedMapDelivery.quotation.totalAmount)
                          : "Free / Warranty"}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Current Status:</span>
                      <p className="font-bold text-[#155EEF]">
                        {selectedMapDelivery.status.replace(/_/g, " ")}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-slate-600 text-sm">
                Select a completed repair order from the left to view customer location & route.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
