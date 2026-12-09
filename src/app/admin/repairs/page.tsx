"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { formatINR, formatDate } from "@/lib/utils";
import {
  Wrench,
  CheckCircle2,
  Clock,
  Phone,
  Plus,
  Trash2,
  X,
  Loader2,
  AlertCircle,
  FileText,
  Send,
  ShieldCheck,
  Smartphone,
  Check,
  ArrowRight,
  Sparkles,
} from "lucide-react";

export default function AdminRepairsPage() {
  const [repairs, setRepairs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"IN_SHOP" | "AWAITING_APPROVAL" | "IN_PROGRESS" | "COMPLETED">("IN_SHOP");

  // Quotation Builder Modal state
  const [quotationModalOpen, setQuotationModalOpen] = useState(false);
  const [currentBooking, setCurrentBooking] = useState<any>(null);
  const [quotationItems, setQuotationItems] = useState<any[]>([
    { itemType: "PART", description: "Display Replacement", unitPrice: 2500, quantity: 1 },
    { itemType: "LABOUR", description: "Labour Charge", unitPrice: 300, quantity: 1 },
  ]);
  const [inspectionNotes, setInspectionNotes] = useState("");
  const [savingQuotation, setSavingQuotation] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/bookings");
      const data = await res.json();
      setRepairs(data.bookings || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenQuotation = (booking: any) => {
    setCurrentBooking(booking);
    setInspectionNotes(booking.inspectionNotes || "");
    if (booking.quotation?.items && booking.quotation.items.length > 0) {
      setQuotationItems(booking.quotation.items);
    } else {
      setQuotationItems([
        { itemType: "PART", description: "Display Replacement", unitPrice: 2500, quantity: 1 },
        { itemType: "LABOUR", description: "Labour Charge", unitPrice: 300, quantity: 1 },
      ]);
    }
    setQuotationModalOpen(true);
  };

  const handleAddItem = () => {
    setQuotationItems([
      ...quotationItems,
      { itemType: "PART", description: "", unitPrice: 0, quantity: 1 },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setQuotationItems(quotationItems.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const updated = [...quotationItems];
    updated[index] = { ...updated[index], [field]: value };
    setQuotationItems(updated);
  };

  const calculateSubtotal = () => {
    return quotationItems.reduce((acc, it) => acc + (Number(it.unitPrice) || 0) * (Number(it.quantity) || 1), 0);
  };

  // Save Quotation Draft or Send to Customer
  const handleSaveQuotation = async (sendToCustomer: boolean) => {
    if (!currentBooking) return;
    setSavingQuotation(true);

    try {
      // 1. Save quotation
      const qRes = await fetch(`/api/bookings/${currentBooking.id}/quotation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: quotationItems,
          tax: 0,
        }),
      });

      if (!qRes.ok) throw new Error("Failed to save quotation.");

      // 2. Update status if sending to customer
      const targetStatus = sendToCustomer ? "AWAITING_CUSTOMER_APPROVAL" : "REPAIR_ESTIMATE_PREPARED";
      await fetch(`/api/bookings/${currentBooking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: targetStatus,
          inspectionNotes,
          historyComment: sendToCustomer
            ? `Official repair quotation of ${formatINR(calculateSubtotal())} prepared and sent to customer.`
            : `Repair draft estimate saved.`,
        }),
      });

      setQuotationModalOpen(false);
      loadData();
    } catch (e: any) {
      alert(e.message || "Failed to process quotation");
    } finally {
      setSavingQuotation(false);
    }
  };

  // Advance Repair Workflow
  const handleAdvanceStatus = async (bookingId: string, status: string, comment: string) => {
    try {
      await fetch(`/api/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          historyComment: comment,
        }),
      });
      loadData();
    } catch (e) {
      console.error(e);
    }
  };

  // Filter based on active workbench tab
  const filteredRepairs = repairs.filter((r) => {
    if (tab === "IN_SHOP") {
      return ["RECEIVED_AT_SHOP", "UNDER_INSPECTION", "REPAIR_ESTIMATE_PREPARED"].includes(r.status);
    }
    if (tab === "AWAITING_APPROVAL") {
      return r.status === "AWAITING_CUSTOMER_APPROVAL";
    }
    if (tab === "IN_PROGRESS") {
      return ["REPAIR_APPROVED", "REPAIR_IN_PROGRESS"].includes(r.status);
    }
    if (tab === "COMPLETED") {
      return ["REPAIR_COMPLETED", "READY_FOR_DELIVERY"].includes(r.status);
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-700 font-bold text-xs uppercase tracking-wider mb-1 border border-purple-200">
            <Sparkles className="w-3.5 h-3.5" />
            Step 3: Service & Repairs (Make Service)
          </div>
          <h1 className="text-2xl font-black text-[#101828] tracking-tight">
            Mustafa Mobile Repair Workbench
          </h1>
          <p className="text-xs text-[#667085]">
            Master technician workbench for hardware diagnosis, itemized spare parts quotations, customer approval, and professional chip-level repairs.
          </p>
        </div>
      </div>

      {/* Workbench Status Tabs */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200/90 shadow-xs flex items-center gap-2 overflow-x-auto text-xs font-semibold">
        {[
          { id: "IN_SHOP", label: "In Shop / Inspection", count: repairs.filter((r) => ["RECEIVED_AT_SHOP", "UNDER_INSPECTION", "REPAIR_ESTIMATE_PREPARED"].includes(r.status)).length },
          { id: "AWAITING_APPROVAL", label: "Awaiting Customer Approval", count: repairs.filter((r) => r.status === "AWAITING_CUSTOMER_APPROVAL").length },
          { id: "IN_PROGRESS", label: "Approved & In Progress", count: repairs.filter((r) => ["REPAIR_APPROVED", "REPAIR_IN_PROGRESS"].includes(r.status)).length },
          { id: "COMPLETED", label: "Repaired & Ready", count: repairs.filter((r) => ["REPAIR_COMPLETED", "READY_FOR_DELIVERY"].includes(r.status)).length },
        ].map((t) => {
          const isActive = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`px-4 py-2 rounded-xl flex items-center gap-2 whitespace-nowrap transition-all ${
                isActive
                  ? "bg-[#155EEF] text-white font-bold shadow-xs"
                  : "text-[#344054] hover:bg-slate-50 hover:text-[#101828]"
              }`}
            >
              <span>{t.label}</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${isActive ? "bg-white/20 text-white" : "bg-slate-100 text-[#667085]"}`}>
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Repairs Table / Cards */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-[#667085]">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#155EEF]" />
            <p className="text-xs mt-2">Loading Workbench...</p>
          </div>
        ) : filteredRepairs.length === 0 ? (
          <div className="py-16 text-center text-[#667085] space-y-2">
            <Wrench className="w-10 h-10 mx-auto text-slate-300" />
            <p className="font-bold text-sm text-[#101828]">No Devices in this Queue</p>
            <p className="text-xs">There are no devices currently in this stage of the workbench.</p>
          </div>
        ) : (
          <div>
            {/* MOBILE WORKBENCH CARDS (Touch-friendly 1-Tap Actions) */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredRepairs.map((r) => (
                <div key={r.id} className="p-4 space-y-3 bg-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono font-bold text-xs text-[#101828]">
                        {r.bookingNumber}
                      </span>
                      <p className="font-bold text-sm text-[#101828] mt-0.5">
                        {r.brand} {r.model}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="px-2.5 py-1 rounded-md bg-[#eff4ff] text-[#155EEF] font-bold text-[10px]">
                        {r.status.replace(/_/g, " ")}
                      </span>
                      {r.quotation?.totalAmount && (
                        <span className="font-mono font-bold text-xs text-[#101828]">
                          {formatINR(r.quotation.totalAmount)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="bg-[#f8fafc] p-3 rounded-xl border border-slate-200 text-xs">
                    <p className="font-semibold text-slate-800">{r.problemCategory}</p>
                    {r.problemDescription && (
                      <p className="text-[#667085] mt-0.5">{r.problemDescription}</p>
                    )}
                  </div>

                  {/* Customer Call & Details */}
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-[#101828]">{r.customer?.name}</p>
                      <p className="text-[11px] text-[#667085]">{r.customer?.phone}</p>
                    </div>
                    <a
                      href={`tel:${r.customer?.phone}`}
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#12B76A] font-bold text-xs flex items-center gap-1 border border-emerald-200"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call Customer</span>
                    </a>
                  </div>

                  {/* 1-Tap Workbench Action Buttons */}
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenQuotation(r)}
                      className="flex-1 py-2 px-3 rounded-xl bg-[#eff4ff] hover:bg-[#d1e0ff] text-[#155EEF] font-bold text-xs flex items-center justify-center gap-1.5 border border-[#d1e0ff]"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{r.quotation ? "Edit Quote" : "Build Quote"}</span>
                    </button>

                    {r.status === "RECEIVED_AT_SHOP" && (
                      <button
                        type="button"
                        onClick={() => handleAdvanceStatus(r.id, "UNDER_INSPECTION", "Inspection commenced on workbench.")}
                        className="flex-1 py-2 px-3 rounded-xl bg-[#155EEF] active:bg-[#0040C1] text-white font-bold text-xs flex items-center justify-center gap-1.5"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>Start Inspection</span>
                      </button>
                    )}

                    {r.status === "AWAITING_CUSTOMER_APPROVAL" && (
                      <button
                        type="button"
                        onClick={() => handleAdvanceStatus(r.id, "REPAIR_APPROVED", "Customer approved estimate verbally / in store.")}
                        className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 active:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Customer Approved ✓</span>
                      </button>
                    )}

                    {r.status === "REPAIR_APPROVED" && (
                      <button
                        type="button"
                        onClick={() => handleAdvanceStatus(r.id, "REPAIR_IN_PROGRESS", "Repair work commenced on workbench.")}
                        className="flex-1 py-2 px-3 rounded-xl bg-[#155EEF] active:bg-[#0040C1] text-white font-bold text-xs flex items-center justify-center gap-1.5"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>Start Repair</span>
                      </button>
                    )}

                    {r.status === "REPAIR_IN_PROGRESS" && (
                      <button
                        type="button"
                        onClick={() => handleAdvanceStatus(r.id, "REPAIR_COMPLETED", "Repair and 24-point testing completed.")}
                        className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 active:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Mark Repair Done ✓</span>
                      </button>
                    )}

                    {["REPAIR_COMPLETED", "READY_FOR_DELIVERY"].includes(r.status) && (
                      <Link
                        href="/admin/delivery"
                        className="flex-1 py-2 px-3 rounded-xl bg-emerald-50 text-emerald-800 font-bold text-xs flex items-center justify-center gap-1.5 border border-emerald-200"
                      >
                        <span>Go to Delivery ↗</span>
                      </Link>
                    )}

                    {["RECEIVED_AT_SHOP", "UNDER_INSPECTION", "REPAIR_ESTIMATE_PREPARED", "AWAITING_CUSTOMER_APPROVAL"].includes(r.status) && (
                      <button
                        type="button"
                        onClick={() => {
                          const reason = prompt("Enter reason for declaring device defective / unrepairable:", "Defective motherboard / beyond economic repair");
                          if (reason) {
                            handleAdvanceStatus(r.id, "CANCELLED", `Defective Device: ${reason}`);
                          }
                        }}
                        className="py-2 px-3 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs flex items-center justify-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Defective / Cancel</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* DESKTOP TABLE VIEW */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs text-[#344054]">
                <thead className="bg-[#f8fafc] text-[#667085] uppercase text-[10px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="p-4">Booking ID</th>
                    <th className="p-4">Device</th>
                    <th className="p-4">Customer & Phone</th>
                    <th className="p-4">Reported Issue</th>
                    <th className="p-4">Stage Status</th>
                    <th className="p-4">Quotation Total</th>
                    <th className="p-4 text-right">Workbench Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRepairs.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-4 font-mono font-bold text-[#101828]">{r.bookingNumber}</td>
                      <td className="p-4">
                        <p className="font-bold text-[#101828]">{r.brand} {r.model}</p>
                        <span className="text-[10px] text-[#667085]">{r.serviceCategory?.name}</span>
                      </td>
                      <td className="p-4">
                        <p className="font-semibold text-[#101828]">{r.customer?.name}</p>
                        <p className="text-[11px] text-[#667085]">{r.customer?.phone}</p>
                      </td>
                      <td className="p-4">
                        <p className="font-medium text-[#101828]">{r.problemCategory}</p>
                        <p className="text-[11px] text-[#667085] truncate max-w-xs">{r.problemDescription}</p>
                      </td>
                      <td className="p-4">
                        <span className="px-2.5 py-1 rounded-md bg-[#eff4ff] text-[#155EEF] font-bold text-[10px]">
                          {r.status.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="p-4 font-mono font-bold text-[#101828]">
                        {r.quotation?.totalAmount ? formatINR(r.quotation.totalAmount) : "Not Created"}
                      </td>
                      <td className="p-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => handleOpenQuotation(r)}
                          className="px-3 py-1.5 rounded-lg bg-[#eff4ff] hover:bg-[#d1e0ff] text-[#155EEF] font-bold text-xs transition-colors"
                        >
                          {r.quotation ? "Edit Quotation" : "Build Quotation"}
                        </button>

                        {r.status === "RECEIVED_AT_SHOP" && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(r.id, "UNDER_INSPECTION", "Inspection commenced on workbench.")}
                            className="px-3 py-1.5 rounded-lg bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs"
                          >
                            Start Inspection
                          </button>
                        )}

                        {r.status === "AWAITING_CUSTOMER_APPROVAL" && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(r.id, "REPAIR_APPROVED", "Customer approved estimate verbally / in store.")}
                            className="px-3 py-1.5 rounded-lg bg-[#12B76A] hover:bg-[#027A48] text-white font-bold text-xs"
                          >
                            Mark Approved ✓
                          </button>
                        )}

                        {r.status === "REPAIR_APPROVED" && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(r.id, "REPAIR_IN_PROGRESS", "Repair work commenced on workbench.")}
                            className="px-3 py-1.5 rounded-lg bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs"
                          >
                            Start Repair
                          </button>
                        )}

                        {r.status === "REPAIR_IN_PROGRESS" && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(r.id, "REPAIR_COMPLETED", "Repair and 24-point testing completed.")}
                            className="px-3 py-1.5 rounded-lg bg-[#12B76A] hover:bg-[#027A48] text-white font-bold text-xs"
                          >
                            Mark Completed ✓
                          </button>
                        )}

                        {["REPAIR_COMPLETED", "READY_FOR_DELIVERY"].includes(r.status) && (
                          <Link
                            href="/admin/delivery"
                            className="px-3 py-1.5 rounded-lg bg-[#eff4ff] hover:bg-[#d1e0ff] text-[#155EEF] font-bold text-xs inline-block"
                          >
                            Go to Delivery ↗
                          </Link>
                        )}

                        {["RECEIVED_AT_SHOP", "UNDER_INSPECTION", "REPAIR_ESTIMATE_PREPARED", "AWAITING_CUSTOMER_APPROVAL"].includes(r.status) && (
                          <button
                            type="button"
                            onClick={() => {
                              const reason = prompt("Enter reason for declaring device defective / unrepairable:", "Defective motherboard / beyond economic repair");
                              if (reason) {
                                handleAdvanceStatus(r.id, "CANCELLED", `Defective Device: ${reason}`);
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs ml-1"
                          >
                            Defective
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ================= QUOTATION BUILDER MODAL ================= */}
      {quotationModalOpen && currentBooking && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white border-0 sm:border sm:border-slate-200 rounded-none sm:rounded-3xl w-full h-[100dvh] sm:h-auto sm:max-h-[90vh] max-w-2xl shadow-2xl flex flex-col overflow-hidden">
            {/* Sticky Modal Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-6 sm:py-4 shrink-0 bg-white">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-black text-[#101828] leading-snug">
                  Repair Estimate: #{currentBooking.bookingNumber}
                </h3>
                <p className="text-xs text-[#667085] mt-0.5 truncate">
                  {currentBooking.brand} {currentBooking.model} • {currentBooking.customer?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuotationModalOpen(false)}
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 transition-colors"
                aria-label="Close quotation modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 space-y-4">
              {/* Inspection Notes */}
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1.5">
                  Inspection &amp; Diagnostic Notes
                </label>
                <textarea
                  rows={3}
                  value={inspectionNotes}
                  onChange={(e) => setInspectionNotes(e.target.value)}
                  placeholder="e.g. Display glass cracked; digitizer intact; internal frame clean. Requires original AMOLED assembly."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm sm:text-xs focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-[#101828] resize-none"
                />
              </div>

              {/* Itemized Breakdown */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#101828]">
                    Parts &amp; Labour Breakdown
                  </span>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#eff4ff] text-xs font-bold text-[#155EEF] hover:bg-[#d1e0ff] transition-colors shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="space-y-2.5 sm:max-h-64 sm:overflow-y-auto sm:pr-1">
                  {quotationItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col sm:flex-row sm:items-center gap-2.5 bg-[#f8fafc] p-3 rounded-2xl sm:rounded-xl border border-slate-200"
                    >
                      {/* Row 1 on mobile: Type select + Delete button */}
                      <div className="flex items-center justify-between gap-2 sm:contents">
                        <select
                          value={item.itemType}
                          onChange={(e) => handleItemChange(idx, "itemType", e.target.value)}
                          className="flex-1 sm:flex-none sm:w-32 px-3 py-2 sm:py-1.5 rounded-lg border border-slate-300 bg-white text-sm sm:text-xs font-semibold text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#155EEF]"
                        >
                          <option value="PART">Spare Part</option>
                          <option value="LABOUR">Labour</option>
                          <option value="OTHER">Other</option>
                        </select>

                        {quotationItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="sm:order-last p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                            aria-label="Remove line item"
                          >
                            <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Row 2 on mobile: Description + Price */}
                      <div className="flex flex-col sm:flex-row gap-2 sm:flex-1 min-w-0">
                        <input
                          type="text"
                          placeholder="Description (e.g. Display Replacement)"
                          value={item.description}
                          onChange={(e) => handleItemChange(idx, "description", e.target.value)}
                          className="w-full sm:flex-1 min-w-0 px-3 py-2 sm:py-1.5 rounded-lg border border-slate-300 bg-white text-sm sm:text-xs text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#155EEF]"
                        />

                        <div className="flex items-center gap-1.5 w-full sm:w-32 px-3 py-2 sm:py-1.5 rounded-lg border border-slate-300 bg-white focus-within:ring-2 focus-within:ring-[#155EEF]">
                          <span className="text-slate-500 font-bold text-sm sm:text-xs shrink-0">₹</span>
                          <input
                            type="number"
                            min={0}
                            inputMode="numeric"
                            placeholder="0"
                            value={item.unitPrice}
                            onChange={(e) => handleItemChange(idx, "unitPrice", Number(e.target.value))}
                            className="w-full min-w-0 bg-transparent text-sm sm:text-xs font-bold text-[#101828] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Total Calculation Display */}
                <div className="p-4 bg-[#eff4ff] border border-[#d1e0ff] rounded-2xl flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#344054]">Total Quotation:</span>
                  <span className="text-lg sm:text-xl font-black text-[#155EEF]">
                    {formatINR(calculateSubtotal())}
                  </span>
                </div>
              </div>
            </div>

            {/* Sticky Footer Buttons */}
            <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5 px-4 py-3.5 sm:px-6 sm:py-4 border-t border-slate-100 bg-white shrink-0 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                disabled={savingQuotation}
                onClick={() => handleSaveQuotation(false)}
                className="w-full sm:w-auto px-4 py-3 sm:py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-[#344054] font-bold text-xs text-center"
              >
                Save Draft
              </button>

              <button
                type="button"
                disabled={savingQuotation}
                onClick={() => handleSaveQuotation(true)}
                className="w-full sm:w-auto px-5 sm:px-6 py-3 sm:py-2.5 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
              >
                {savingQuotation ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Send to Customer</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
