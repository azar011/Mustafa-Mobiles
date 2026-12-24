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
  FileText,
  Send,
  ShieldCheck,
} from "lucide-react";
import { AdminTitle, FilterTabs, StatusChip, Loading, EmptyState } from "@/components/admin/ui";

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

      if (!qRes.ok) throw new Error((await qRes.json().catch(() => null))?.error || "Failed to save quotation.");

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
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          historyComment: comment,
        }),
      });
      if (!res.ok) alert((await res.json().catch(() => null))?.error || "Could not update the repair.");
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
      <AdminTitle title="Repair workbench" sub="Diagnose, quote, get customer approval and repair." />

      <FilterTabs
        value={tab}
        onChange={(id) => setTab(id as any)}
        tabs={[
          { id: "IN_SHOP", label: "In Shop / Inspection", count: repairs.filter((r) => ["RECEIVED_AT_SHOP", "UNDER_INSPECTION", "REPAIR_ESTIMATE_PREPARED"].includes(r.status)).length },
          { id: "AWAITING_APPROVAL", label: "Awaiting Customer Approval", count: repairs.filter((r) => r.status === "AWAITING_CUSTOMER_APPROVAL").length },
          { id: "IN_PROGRESS", label: "Approved & In Progress", count: repairs.filter((r) => ["REPAIR_APPROVED", "REPAIR_IN_PROGRESS"].includes(r.status)).length },
          { id: "COMPLETED", label: "Repaired & Ready", count: repairs.filter((r) => ["REPAIR_COMPLETED", "READY_FOR_DELIVERY"].includes(r.status)).length },
        ].map((t) => ({ id: t.id, label: <>{t.label}<span className="tabular ml-1.5 text-slate-600">{t.count}</span></> }))}
      />

      {/* Repairs Table / Cards */}
      <div>
        {loading ? (
          <Loading text="Loading Workbench..." />
        ) : filteredRepairs.length === 0 ? (
          <EmptyState title="No Devices in this Queue">There are no devices currently in this stage of the workbench.</EmptyState>
        ) : (
          <div>
            {/* MOBILE WORKBENCH CARDS (Touch-friendly 1-Tap Actions) */}
            <div className="md:hidden divide-y divide-slate-300 border-t-2 border-navy-900">
              {filteredRepairs.map((r) => (
                <div key={r.id} className="rise space-y-2.5 py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono font-bold text-sm text-[#101828]">
                        {r.bookingNumber}
                      </span>
                      <p className="font-bold text-sm text-[#101828] mt-0.5">
                        {r.brand} {r.model}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <StatusChip status={r.status} />
                      {r.quotation?.totalAmount && (
                        <span className="font-mono font-bold text-sm text-[#101828]">
                          {formatINR(r.quotation.totalAmount)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="bg-[#f8fafc] p-3 rounded-xl border border-slate-200 text-sm">
                    <p className="font-semibold text-slate-800">{r.problemCategory}</p>
                    {r.problemDescription && (
                      <p className="text-slate-600 mt-0.5">{r.problemDescription}</p>
                    )}
                  </div>

                  {/* Customer Call & Details */}
                  <div className="flex items-center justify-between text-sm">
                    <div>
                      <p className="font-bold text-[#101828]">{r.customer?.name}</p>
                      <p className="text-xs text-slate-600">{r.customer?.phone}</p>
                    </div>
                    <a
                      href={`tel:${r.customer?.phone}`}
                      className="adm-btn adm-btn-secondary"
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
                      className="adm-btn adm-btn-secondary flex-1"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{r.quotation ? "Edit Quote" : "Build Quote"}</span>
                    </button>

                    {r.status === "RECEIVED_AT_SHOP" && (
                      <button
                        type="button"
                        onClick={() => handleAdvanceStatus(r.id, "UNDER_INSPECTION", "Inspection commenced on workbench.")}
                        className="adm-btn adm-btn-primary flex-1"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>Start Inspection</span>
                      </button>
                    )}

                    {r.status === "AWAITING_CUSTOMER_APPROVAL" && (
                      <button
                        type="button"
                        onClick={() => handleAdvanceStatus(r.id, "REPAIR_APPROVED", "Customer approved estimate verbally / in store.")}
                        className="adm-btn adm-btn-success flex-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Customer Approved ✓</span>
                      </button>
                    )}

                    {r.status === "REPAIR_APPROVED" && (
                      <button
                        type="button"
                        onClick={() => handleAdvanceStatus(r.id, "REPAIR_IN_PROGRESS", "Repair work commenced on workbench.")}
                        className="adm-btn adm-btn-primary flex-1"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>Start Repair</span>
                      </button>
                    )}

                    {r.status === "REPAIR_IN_PROGRESS" && (
                      <button
                        type="button"
                        onClick={() => handleAdvanceStatus(r.id, "REPAIR_COMPLETED", "Repair and 24-point testing completed.")}
                        className="adm-btn adm-btn-success flex-1"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Mark Repair Done ✓</span>
                      </button>
                    )}

                    {["REPAIR_COMPLETED", "READY_FOR_DELIVERY"].includes(r.status) && (
                      <Link
                        href="/admin/delivery"
                        className="adm-btn adm-btn-secondary flex-1"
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
                        className="adm-btn adm-btn-danger"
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
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Booking ID</th>
                    <th>Device</th>
                    <th>Customer & Phone</th>
                    <th>Reported Issue</th>
                    <th>Stage Status</th>
                    <th>Quotation Total</th>
                    <th className="text-right">Workbench Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRepairs.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                      <td className="font-mono font-bold text-[#101828]">{r.bookingNumber}</td>
                      <td data-label="Device">
                        <p className="font-bold text-[#101828]">{r.brand} {r.model}</p>
                        <span className="text-xs text-slate-600">{r.serviceCategory?.name}</span>
                      </td>
                      <td data-label="Customer & Phone">
                        <p className="font-semibold text-[#101828]">{r.customer?.name}</p>
                        <p className="text-xs text-slate-600">{r.customer?.phone}</p>
                      </td>
                      <td data-label="Reported Issue">
                        <p className="font-medium text-[#101828]">{r.problemCategory}</p>
                        <p className="text-xs text-slate-600 truncate max-w-xs">{r.problemDescription}</p>
                      </td>
                      <td data-label="Stage Status">
                        <StatusChip status={r.status} />
                      </td>
                      <td data-label="Quotation Total" className="font-mono font-bold text-[#101828]">
                        {r.quotation?.totalAmount ? formatINR(r.quotation.totalAmount) : "Not Created"}
                      </td>
                      <td className="md:text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => handleOpenQuotation(r)}
                          className="adm-btn adm-btn-secondary"
                        >
                          {r.quotation ? "Edit Quotation" : "Build Quotation"}
                        </button>

                        {r.status === "RECEIVED_AT_SHOP" && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(r.id, "UNDER_INSPECTION", "Inspection commenced on workbench.")}
                            className="adm-btn adm-btn-primary"
                          >
                            Start Inspection
                          </button>
                        )}

                        {r.status === "AWAITING_CUSTOMER_APPROVAL" && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(r.id, "REPAIR_APPROVED", "Customer approved estimate verbally / in store.")}
                            className="adm-btn adm-btn-success"
                          >
                            Mark Approved ✓
                          </button>
                        )}

                        {r.status === "REPAIR_APPROVED" && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(r.id, "REPAIR_IN_PROGRESS", "Repair work commenced on workbench.")}
                            className="adm-btn adm-btn-primary"
                          >
                            Start Repair
                          </button>
                        )}

                        {r.status === "REPAIR_IN_PROGRESS" && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(r.id, "REPAIR_COMPLETED", "Repair and 24-point testing completed.")}
                            className="adm-btn adm-btn-success"
                          >
                            Mark Completed ✓
                          </button>
                        )}

                        {["REPAIR_COMPLETED", "READY_FOR_DELIVERY"].includes(r.status) && (
                          <Link
                            href="/admin/delivery"
                            className="adm-btn adm-btn-secondary"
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
                            className="adm-btn adm-btn-danger"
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
        <div className="adm-overlay fixed inset-0 z-[60] bg-navy-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="adm-dialog bg-white border-0 sm:border sm:border-slate-200 rounded-none sm:rounded-2xl w-full h-[100dvh] sm:h-auto sm:max-h-[90vh] max-w-2xl shadow-2xl flex flex-col overflow-hidden">
            {/* Sticky Modal Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-6 sm:py-4 shrink-0 bg-white">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-[#101828] leading-snug">
                  Repair Estimate: #{currentBooking.bookingNumber}
                </h3>
                <p className="text-sm text-slate-600 mt-0.5 truncate">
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
                <label htmlFor="admin-repairs-inspection-amp-diagnosti" className="field-label">
                  Inspection &amp; Diagnostic Notes
                </label>
                <textarea id="admin-repairs-inspection-amp-diagnosti"
                  rows={3}
                  value={inspectionNotes}
                  onChange={(e) => setInspectionNotes(e.target.value)}
                  placeholder="e.g. Display glass cracked; digitizer intact; internal frame clean. Requires original AMOLED assembly."
                  className="field py-3"
                />
              </div>

              {/* Itemized Breakdown */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#101828]">
                    Parts &amp; Labour Breakdown
                  </span>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="adm-btn adm-btn-secondary shrink-0"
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
                          className="field flex-1"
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
                          className="field sm:flex-1"
                        />

                        <div className="flex items-center gap-1.5 w-full sm:w-32 px-3 py-2 sm:py-1.5 rounded-lg border border-slate-300 bg-white focus-within:ring-2 focus-within:ring-[#155EEF]">
                          <span className="text-slate-500 font-bold text-sm sm:text-sm shrink-0">₹</span>
                          <input
                            type="number"
                            min={0}
                            inputMode="numeric"
                            placeholder="0"
                            value={item.unitPrice}
                            onChange={(e) => handleItemChange(idx, "unitPrice", Number(e.target.value))}
                            className="w-full min-w-0 bg-transparent text-sm sm:text-sm font-bold text-[#101828] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Total Calculation Display */}
                <div className="p-4 bg-[#eff4ff] border border-[#d1e0ff] rounded-2xl flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#344054]">Total Quotation:</span>
                  <span className="text-lg sm:text-xl font-bold text-[#155EEF]">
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
                className="adm-btn adm-btn-secondary w-full"
              >
                Save Draft
              </button>

              <button
                type="button"
                disabled={savingQuotation}
                onClick={() => handleSaveQuotation(true)}
                className="adm-btn adm-btn-primary w-full"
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
