"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { formatINR, formatDate } from "@/lib/utils";
import {
  CheckCircle2,
  Clock,
  Wrench,
  Truck,
  MapPin,
  X,
  Loader2,
  Phone,
  FileText,
  Navigation,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Send,
  AlertTriangle,
  ArrowRight,
  IndianRupee,
  AlertCircle,
  Copy,
  Smartphone,
  RotateCcw,
} from "lucide-react";
import { AdminTitle, SearchField, FilterTabs, StatusChip, Loading, EmptyState } from "@/components/admin/ui";
import ResetOperationalDataModal from "@/components/admin/ResetOperationalDataModal";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { buildCustomerWhatsAppUrl } from "@/lib/whatsapp";

const getBookingWhatsAppHref = (booking: any) =>
  buildCustomerWhatsAppUrl(
    booking?.customer?.phone,
    `Hello ${booking?.customer?.name || "Customer"}, this is Mustafa Mobiles regarding your service booking #${booking?.bookingNumber || ""} (${[booking?.brand, booking?.model].filter(Boolean).join(" ") || "Mobile"}).`
  );

// Exactly requested 4-Stage Owner Process Workflow
const OWNER_WORKFLOW_STAGES = [
  {
    id: "ALL",
    number: "0",
    label: "All Bookings",
    desc: "Complete history",
    statuses: [],
  },
  {
    id: "STAGE_1_ORDERS",
    number: "1",
    label: "1. Service Orders",
    desc: "Incoming requests",
    statuses: ["PENDING_PAYMENT", "PAYMENT_COMPLETED", "PICKUP_REQUESTED"],
  },
  {
    id: "STAGE_2_PICKUP",
    number: "2",
    label: "2. Pickup Dispatch",
    desc: "Collect & bring to shop",
    statuses: ["PICKUP_ASSIGNED", "DEVICE_PICKED_UP", "RECEIVED_AT_SHOP"],
  },
  {
    id: "STAGE_3_SERVICE",
    number: "3",
    label: "3. Service & Repairs",
    desc: "Workbench diagnostics & repair",
    statuses: [
      "UNDER_INSPECTION",
      "REPAIR_ESTIMATE_PREPARED",
      "AWAITING_CUSTOMER_APPROVAL",
      "REPAIR_APPROVED",
      "REPAIR_IN_PROGRESS",
    ],
  },
  {
    id: "STAGE_4_DELIVERY",
    number: "4",
    label: "4. Return Delivery",
    desc: "Deliver product again",
    statuses: [
      "REPAIR_COMPLETED",
      "READY_FOR_DELIVERY",
      "DELIVERY_ASSIGNED",
      "OUT_FOR_DELIVERY",
    ],
  },
  {
    id: "DELIVERED_CLOSED",
    number: "✓",
    label: "Delivered & Closed",
    desc: "Completed services",
    statuses: ["DELIVERED"],
  },
  {
    id: "CANCELLED_REJECTED",
    number: "✕",
    label: "Rejected / Cancelled",
    desc: "Beyond 20 KM / Defective / Cancelled",
    statuses: ["CANCELLED"],
  },
];

const REJECTION_REASONS = [
  "Customer requested cancellation on call",
  "Customer unreachable / No answer on call",
  "Exceeds 20 KM Coverage Limit (Shop visit required)",
  "Defective Motherboard / Device Beyond Repair",
  "Spare Parts Unavailable for this Model",
  "Other Reason",
];

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [updating, setUpdating] = useState(false);
  const [actionNotes, setActionNotes] = useState("");
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Rejection Modal State
  const [rejectionBooking, setRejectionBooking] = useState<any>(null);
  const [selectedReason, setSelectedReason] = useState(REJECTION_REASONS[0]);
  const [rejectionNotes, setRejectionNotes] = useState("");
  const [refundChoice, setRefundChoice] = useState<"SCHEDULE" | "INSTANT">("SCHEDULE");
  const [instantRefundRef, setInstantRefundRef] = useState("");
  const [submittingRejection, setSubmittingRejection] = useState(false);

  // Payback Modal State
  const [paybackBooking, setPaybackBooking] = useState<any>(null);
  const [paybackCustomerUpi, setPaybackCustomerUpi] = useState("");
  const [paybackMethod, setPaybackMethod] = useState("UPI / GPay / PhonePe");
  const [paybackRefId, setPaybackRefId] = useState("");
  const [paybackNotes, setPaybackNotes] = useState("");
  const [submittingPayback, setSubmittingPayback] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  const resolveCustomerUpi = (b: any) => {
    if (!b) return "";
    const pickupPmt = (b.payments || []).find(
      (p: any) => p.paymentType === "PICKUP_FEE" || p.amount === b.pickupFee
    );
    return (
      b.customerUpiId ||
      pickupPmt?.customerUpiId ||
      (pickupPmt?.metadata as any)?.customerUpiId ||
      ""
    );
  };

  const openPaybackModal = (b: any) => {
    const upi = resolveCustomerUpi(b);
    setPaybackBooking(b);
    setPaybackCustomerUpi(upi);
    setPaybackNotes(upi ? `Refunded to customer UPI ${upi}` : "");
    setPaybackRefId("");
  };

  const fetchBookings = () => {
    setLoading(true);
    fetch(`/api/bookings?search=${encodeURIComponent(search)}`)
      .then((res) => res.json())
      .then((d) => {
        setBookings(d.bookings || []);
        if (selectedBooking) {
          const updated = (d.bookings || []).find((b: any) => b.id === selectedBooking.id);
          if (updated) setSelectedBooking(updated);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBookings();
  }, [search]);

  // Stage counters for owner dashboard cards
  const countStage1 = bookings.filter((b) =>
    ["PENDING_PAYMENT", "PAYMENT_COMPLETED", "PICKUP_REQUESTED"].includes(b.status)
  ).length;

  const countStage2 = bookings.filter((b) =>
    ["PICKUP_ASSIGNED", "DEVICE_PICKED_UP", "RECEIVED_AT_SHOP"].includes(b.status)
  ).length;

  const countStage3 = bookings.filter((b) =>
    [
      "UNDER_INSPECTION",
      "REPAIR_ESTIMATE_PREPARED",
      "AWAITING_CUSTOMER_APPROVAL",
      "REPAIR_APPROVED",
      "REPAIR_IN_PROGRESS",
    ].includes(b.status)
  ).length;

  const countStage4 = bookings.filter((b) =>
    [
      "REPAIR_COMPLETED",
      "READY_FOR_DELIVERY",
      "DELIVERY_ASSIGNED",
      "OUT_FOR_DELIVERY",
    ].includes(b.status)
  ).length;

  const countCancelled = bookings.filter((b) => b.status === "CANCELLED").length;

  const stageCounts: Record<string, number> = {
    STAGE_1_ORDERS: countStage1,
    STAGE_2_PICKUP: countStage2,
    STAGE_3_SERVICE: countStage3,
    STAGE_4_DELIVERY: countStage4,
    CANCELLED_REJECTED: countCancelled,
  };

  // Filter Bookings by active workflow tab
  const filteredBookings = bookings.filter((b) => {
    if (activeTab === "ALL") return true;
    const tabObj = OWNER_WORKFLOW_STAGES.find((t) => t.id === activeTab);
    return tabObj?.statuses.includes(b.status);
  });

  // Resilient 1-Click Action Handler for Mustafa (Owner-Technician)
  const handleQuickAction = async (newStatus: string, defaultComment?: string, targetBooking?: any) => {
    const target = targetBooking || selectedBooking;
    if (!target) return;
    setUpdating(true);
    setFeedbackMsg(null);

    const comment = actionNotes.trim() || defaultComment || `Stage updated to ${newStatus.replace(/_/g, " ")}`;

    try {
      const res = await fetch(`/api/bookings/${target.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus,
          historyComment: comment,
          inspectionNotes: newStatus === "UNDER_INSPECTION" ? comment : undefined,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to update booking status.");
      }

      setSelectedBooking(data.booking);
      setActionNotes("");
      setFeedbackMsg(`✓ Updated to ${newStatus.replace(/_/g, " ")}`);
      fetchBookings();
    } catch (err: any) {
      alert(err.message || "Failed to update booking status. Please try again.");
    } finally {
      setUpdating(false);
    }
  };

  // Rejection & Cancellation Handler for Master Admin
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

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to reject booking.");
      }

      setFeedbackMsg(`✓ Booking #${rejectionBooking.bookingNumber} rejected / cancelled.`);
      setRejectionBooking(null);
      setRejectionNotes("");
      setRefundChoice("SCHEDULE");
      setInstantRefundRef("");
      if (selectedBooking?.id === rejectionBooking.id) {
        setSelectedBooking(null);
      }
      fetchBookings();
    } catch (err: any) {
      alert(err.message || "Failed to reject booking.");
    } finally {
      setSubmittingRejection(false);
    }
  };

  // Payback Handler for Master Admin
  const handleProcessPayback = async () => {
    if (!paybackBooking) return;
    setSubmittingPayback(true);
    try {
      const res = await fetch(`/api/bookings/${paybackBooking.id}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: paybackBooking.pickupFee,
          method: paybackMethod,
          refId: paybackRefId.trim() || undefined,
          notes: paybackNotes.trim() || undefined,
          customerUpiId: paybackCustomerUpi.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to process payback");

      setFeedbackMsg(`✓ Pickup fee of ₹${paybackBooking.pickupFee} recorded as refunded to customer!`);
      setPaybackBooking(null);
      setPaybackRefId("");
      setPaybackNotes("");
      fetchBookings();
      if (selectedBooking?.id === paybackBooking.id) {
        const bRes = await fetch(`/api/bookings/${paybackBooking.id}`);
        const bData = await bRes.json();
        if (bData.booking) setSelectedBooking(bData.booking);
      }
    } catch (err: any) {
      alert(err.message || "Failed to process payback");
    } finally {
      setSubmittingPayback(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminTitle title="Service bookings" sub="Orders, doorstep pickup, repair workbench and return delivery.">
        <button
          type="button"
          onClick={() => setIsResetModalOpen(true)}
          className="adm-btn adm-btn-danger"
          title="Clear all operational service bookings, orders, and deliveries to start fresh"
        >
          <RotateCcw className="w-4 h-4" />
          Reset Orders / Start Fresh
        </button>
      </AdminTitle>

      <div>
        <FilterTabs
          value={activeTab}
          onChange={setActiveTab}
          tabs={OWNER_WORKFLOW_STAGES.map((tab) => ({
            id: tab.id,
            label: (
              <>
                {tab.label}
                {stageCounts[tab.id] !== undefined && <span className="tabular ml-1.5 text-slate-600">{stageCounts[tab.id]}</span>}
              </>
            ),
          }))}
        />
        <p className="mt-2 text-sm text-slate-600">{OWNER_WORKFLOW_STAGES.find((t) => t.id === activeTab)?.desc}</p>
      </div>

      <SearchField label="Search bookings" placeholder="Booking ID, name, mobile, device" value={search} onChange={setSearch} />

      {/* Bookings Table */}
      <div>
        {loading ? (
          <Loading text="Loading Service Queue..." />
        ) : filteredBookings.length === 0 ? (
          <EmptyState title="No Bookings in this Stage">There are no bookings matching the selected workflow tab or search filter.</EmptyState>
        ) : (
          <div>
            {/* MOBILE VIEW (Touch-Optimized Cards with 1-Tap Thumb Actions) */}
            <div className="md:hidden divide-y divide-slate-300 border-t-2 border-navy-900">
              {filteredBookings.map((b) => (
                <div key={b.id} className="rise space-y-2.5 py-4">
                  {/* Top row: ID, Status, Date */}
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono font-bold text-sm text-[#101828]">
                        {b.bookingNumber}
                      </span>
                      <span className="text-xs text-slate-600 ml-2">
                        {formatDate(b.createdAt)}
                      </span>
                    </div>
                    <StatusChip status={b.status} />
                  </div>

                  {/* Device & Issue details */}
                  <div>
                    <p className="font-bold text-base text-[#101828]">
                      {b.brand} {b.model}
                    </p>
                    <p className="text-sm text-slate-600 mt-0.5">
                      <span className="font-semibold text-slate-800">{b.problemCategory}</span>
                      {b.problemDescription && ` — ${b.problemDescription}`}
                    </p>
                  </div>

                  {/* Customer Information & 1-Tap Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 break-words">
                      <p className="font-bold text-sm text-[#101828]">{b.customer?.name}</p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        <p className="text-xs text-slate-600">{b.customer?.phone}</p>
                        {b.phoneVerified && (
                          <span className="inline-flex items-center gap-0.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-full">
                            <ShieldCheck className="w-2.5 h-2.5" />
                            Verified
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <a
                        href={`tel:${b.customer?.phone}`}
                        className="adm-btn adm-btn-secondary"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Call</span>
                      </a>
                      <a
                        href={`https://maps.google.com/maps?daddr=${b.address?.latitude || 10.7868},${b.address?.longitude || 78.7003}`}
                        target="_blank"
                        rel="noreferrer"
                        className="adm-btn adm-btn-secondary"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>Route</span>
                      </a>
                    </div>
                  </div>

                  {/* Distance & Fee Badges */}
                  <div className="flex items-center justify-between text-sm pt-1">
                    <div>
                      {b.distanceKm > 20 ? (
                        <span className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                          {b.distanceKm} KM (Exceeds 20 KM)
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-[#155EEF] bg-[#eff4ff] border border-blue-100 px-2 py-0.5 rounded-md">
                          {b.distanceKm} KM (Within 20 KM)
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                        b.pickupFeePaid ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {b.pickupFeePaid ? `Fee Paid ${formatINR(b.pickupFee)}` : `Fee Unpaid`}
                    </span>
                  </div>

                  {/* PROMINENT 1-TAP THUMB ACTIONS (Directly on Mobile Card) */}
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
                    {/* Step 1 Intake: Call Customer, then Accept or Reject */}
                    {["PENDING_PAYMENT", "PAYMENT_COMPLETED", "PICKUP_REQUESTED"].includes(b.status) && (
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => {
                          setSelectedBooking(b);
                          handleQuickAction(
                            "PICKUP_ASSIGNED",
                            `Admin called +91 ${b.customer?.phone} and accepted doorstep pickup.`,
                            b
                          );
                        }}
                        className="adm-btn adm-btn-success flex-1"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Accept Pickup</span>
                      </button>
                    )}

                    {/* Step 2 Picked Up */}
                    {b.status === "PICKUP_ASSIGNED" && (
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => {
                          setSelectedBooking(b);
                          handleQuickAction("DEVICE_PICKED_UP", "Device collected from customer doorstep.", b);
                        }}
                        className="adm-btn adm-btn-primary flex-1"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Mark Picked Up (Collected)</span>
                      </button>
                    )}

                    {/* Step 2 Reached Shop */}
                    {b.status === "DEVICE_PICKED_UP" && (
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => {
                          setSelectedBooking(b);
                          handleQuickAction("RECEIVED_AT_SHOP", "Device reached shop and ready for inspection.", b);
                        }}
                        className="adm-btn adm-btn-primary flex-1"
                      >
                        <MapPin className="w-4 h-4" />
                        <span>Mark Arrived at Shop</span>
                      </button>
                    )}

                    {/* Step 3 Inspection / Quotation */}
                    {b.status === "RECEIVED_AT_SHOP" && (
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => {
                          setSelectedBooking(b);
                          handleQuickAction("UNDER_INSPECTION", "Inspection & chip diagnosis commenced.", b);
                        }}
                        className="adm-btn adm-btn-primary flex-1"
                      >
                        <Clock className="w-4 h-4" />
                        <span>Start Inspection</span>
                      </button>
                    )}

                    {["UNDER_INSPECTION", "REPAIR_ESTIMATE_PREPARED"].includes(b.status) && (
                      <Link
                        href={`/admin/repairs?bookingId=${b.id}`}
                        className="adm-btn adm-btn-secondary flex-1"
                      >
                        <FileText className="w-4 h-4" />
                        <span>Build Quotation (₹) ↗</span>
                      </Link>
                    )}

                    {/* Step 3 Customer Approved */}
                    {b.status === "AWAITING_CUSTOMER_APPROVAL" && (
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => {
                          setSelectedBooking(b);
                          handleQuickAction("REPAIR_APPROVED", "Customer approved estimate verbally / in store.", b);
                        }}
                        className="adm-btn adm-btn-success flex-1"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Customer Approved - Start Repair</span>
                      </button>
                    )}

                    {b.status === "REPAIR_APPROVED" && (
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => {
                          setSelectedBooking(b);
                          handleQuickAction("REPAIR_IN_PROGRESS", "Repair work commenced on workbench.", b);
                        }}
                        className="adm-btn adm-btn-primary flex-1"
                      >
                        <Wrench className="w-4 h-4" />
                        <span>Start Repair (In Progress)</span>
                      </button>
                    )}

                    {b.status === "REPAIR_IN_PROGRESS" && (
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => {
                          setSelectedBooking(b);
                          handleQuickAction("REPAIR_COMPLETED", "Repair and 24-point testing completed.", b);
                        }}
                        className="adm-btn adm-btn-success flex-1"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Mark Repair Completed ✓</span>
                      </button>
                    )}

                    {/* Step 4 Delivery */}
                    {["REPAIR_COMPLETED", "READY_FOR_DELIVERY", "DELIVERY_ASSIGNED"].includes(b.status) && (
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => {
                          setSelectedBooking(b);
                          handleQuickAction("OUT_FOR_DELIVERY", "Dispatched for return delivery to customer.", b);
                        }}
                        className="adm-btn adm-btn-primary flex-1"
                      >
                        <Truck className="w-4 h-4" />
                        <span>Take Out for Delivery</span>
                      </button>
                    )}

                    {b.status === "OUT_FOR_DELIVERY" && (
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => {
                          setSelectedBooking(b);
                          handleQuickAction("DELIVERED", "Delivered safely to customer. Payment collected.", b);
                        }}
                        className="adm-btn adm-btn-success flex-1"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Delivered & Settled ✓</span>
                      </button>
                    )}

                    {/* Details modal trigger button */}
                    <button
                      type="button"
                      onClick={() => setSelectedBooking(b)}
                      className="adm-btn adm-btn-secondary"
                    >
                      Details
                    </button>

                    {b.status !== "CANCELLED" && b.status !== "DELIVERED" && (
                      <button
                        type="button"
                        onClick={() => {
                          setRejectionBooking(b);
                          setSelectedReason(
                            b.distanceKm > 20
                              ? REJECTION_REASONS[0]
                              : REJECTION_REASONS[1]
                          );
                        }}
                        className="adm-btn adm-btn-danger"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    )}

                    {getBookingWhatsAppHref(b) && (
                      <a
                        href={getBookingWhatsAppHref(b)!}
                        target="_blank"
                        rel="noreferrer"
                        className="adm-btn adm-btn-secondary"
                        title="Chat with Customer on WhatsApp"
                      >
                        <WhatsAppIcon className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    )}

                    {b.status === "CANCELLED" && b.pickupFeePaid && (() => {
                      const pmt = (b.payments || []).find((p: any) => p.paymentType === "PICKUP_FEE" || p.amount === b.pickupFee);
                      const ref = pmt?.refunds?.[0] || (b.payments || []).flatMap((p: any) => p.refunds || [])[0];
                      const done = ref?.status === "PROCESSED" || pmt?.status === "REFUNDED";

                      if (done) {
                        return (
                          <span className="py-2.5 px-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-sm flex items-center justify-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Refunded ✓</span>
                          </span>
                        );
                      }

                      return (
                        <button
                          type="button"
                          onClick={() => openPaybackModal(b)}
                          className="adm-btn adm-btn-primary"
                        >
                          <IndianRupee className="w-3.5 h-3.5" />
                          <span>Payback Fee (₹{b.pickupFee})</span>
                        </button>
                      );
                    })()}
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
                    <th>Customer</th>
                    <th>Device & Problem</th>
                    <th>Pickup Address & Distance</th>
                    <th>Pickup Fee</th>
                    <th>Current Stage</th>
                    <th>Date</th>
                    <th className="text-right">Owner Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBookings.map((b) => (
                    <tr
                      key={b.id}
                      className={`hover:bg-slate-50 transition-colors cursor-pointer ${
                        selectedBooking?.id === b.id ? "bg-[#eff4ff]/40" : ""
                      }`}
                      onClick={() => setSelectedBooking(b)}
                    >
                      <td className="font-mono font-bold text-[#101828]">
                        {b.bookingNumber}
                      </td>
                      <td data-label="Customer">
                        <p className="font-bold text-[#101828]">{b.customer?.name}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <p className="text-xs text-slate-600">{b.customer?.phone}</p>
                          {b.phoneVerified && (
                            <span className="inline-flex items-center gap-0.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-full">
                              ✓ Verified
                            </span>
                          )}
                        </div>
                      </td>
                      <td data-label="Device & Problem">
                        <p className="font-semibold text-[#101828]">
                          {b.brand} {b.model}
                        </p>
                        <p className="text-xs text-slate-600 truncate max-w-xs">{b.problemCategory}</p>
                      </td>
                      <td data-label="Pickup Address & Distance">
                        <p className="truncate max-w-xs">{b.address?.area || b.address?.city}</p>
                        <div className="pt-0.5">
                          {b.distanceKm > 20 ? (
                            <span className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                              {b.distanceKm} KM (Exceeds 20 KM - Shop Visit)
                            </span>
                          ) : (
                            <span className="text-xs font-bold text-[#155EEF]">
                              {b.distanceKm} KM (Within 20 KM)
                            </span>
                          )}
                        </div>
                      </td>
                      <td data-label="Pickup Fee">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-bold ${
                            b.pickupFeePaid
                              ? "bg-[#edfcf2] text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {b.pickupFeePaid ? `Paid ${formatINR(b.pickupFee)}` : `Unpaid`}
                        </span>
                      </td>
                      <td data-label="Current Stage">
                        <StatusChip status={b.status === "PICKUP_REQUESTED" ? "CALL & CONFIRM" : b.status} tone={b.status === "PICKUP_REQUESTED" ? "amber" : undefined} />
                      </td>
                      <td data-label="Date" className="text-slate-600 text-xs">
                        {formatDate(b.createdAt)}
                      </td>
                      <td className="md:text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {["PENDING_PAYMENT", "PAYMENT_COMPLETED", "PICKUP_REQUESTED"].includes(b.status) && (
                            <>
                              <a
                                href={`tel:${b.customer?.phone}`}
                                onClick={(e) => e.stopPropagation()}
                                className="adm-btn adm-btn-secondary"
                                title="Call Customer to Confirm"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                <span>Call</span>
                              </a>
                              <button
                                type="button"
                                disabled={updating}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedBooking(b);
                                  handleQuickAction(
                                    "PICKUP_ASSIGNED",
                                    `Admin called +91 ${b.customer?.phone} and accepted doorstep pickup.`,
                                    b
                                  );
                                }}
                                className="adm-btn adm-btn-success"
                                title="Accept Pickup after Call"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Accept</span>
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedBooking(b);
                            }}
                            className="adm-btn adm-btn-primary"
                          >
                            Open Workspace
                          </button>
                          {b.status !== "CANCELLED" && b.status !== "DELIVERED" && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setRejectionBooking(b);
                                setSelectedReason(
                                  b.distanceKm > 20
                                    ? REJECTION_REASONS[0]
                                    : REJECTION_REASONS[1]
                                );
                              }}
                              className="adm-btn adm-btn-danger"
                              title="Reject Pickup / Cancel Request"
                            >
                              Reject
                            </button>
                          )}

                          {getBookingWhatsAppHref(b) && (
                            <a
                              href={getBookingWhatsAppHref(b)!}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="adm-btn adm-btn-secondary"
                              title="Chat with Customer on WhatsApp"
                            >
                              <WhatsAppIcon className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </a>
                          )}

                          {b.status === "CANCELLED" && b.pickupFeePaid && (() => {
                            const pmt = (b.payments || []).find((p: any) => p.paymentType === "PICKUP_FEE" || p.amount === b.pickupFee);
                            const ref = pmt?.refunds?.[0] || (b.payments || []).flatMap((p: any) => p.refunds || [])[0];
                            const done = ref?.status === "PROCESSED" || pmt?.status === "REFUNDED";

                            if (done) {
                              return (
                                <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-xs flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>Refunded ✓</span>
                                </span>
                              );
                            }

                            return (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openPaybackModal(b);
                                }}
                                className="adm-btn adm-btn-primary"
                                title="Click to payback pickup fee"
                              >
                                <IndianRupee className="w-3 h-3" />
                                <span>Payback Fee (₹{b.pickupFee})</span>
                              </button>
                            );
                          })()}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ================= DETAILED SERVICE WORKSPACE MODAL ================= */}
      {selectedBooking && (
        <div className="adm-overlay fixed inset-0 z-50 bg-navy-950/60 flex items-center justify-center p-0 sm:p-5 overflow-y-auto">
          <div className="adm-dialog bg-white border-0 sm:border sm:border-slate-200 rounded-none sm:rounded-2xl w-full h-full sm:h-auto sm:max-h-[92vh] max-w-5xl shadow-2xl overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#101828] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div>
                  <h3 className="text-sm sm:text-base font-bold tracking-tight text-white">
                    Service Workspace: #{selectedBooking.bookingNumber}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300">
                    Device: {selectedBooking.brand} {selectedBooking.model} • Customer: {selectedBooking.customer?.name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedBooking(null)}
                className="p-2 rounded-xl text-slate-500 hover:text-white hover:bg-white/10 active:scale-95"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Two-Column Body */}
            <div className="p-4 sm:p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 text-sm">
              {/* LEFT SIDE: Customer, Device & Booking Info (5 cols) */}
              <div className="lg:col-span-5 space-y-4 border-b lg:border-b-0 lg:border-r border-slate-200 lg:pr-6">
                {/* 1. Customer Details */}
                <div className="bg-[#f8fafc] p-4 rounded-2xl border border-slate-200 space-y-2.5">
                  <span className="text-xs font-bold text-slate-600  block">
                    Customer Details
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#101828]">
                      {selectedBooking.customer?.name}
                    </p>
                    <a
                      href={`tel:${selectedBooking.customer?.phone}`}
                      className="inline-flex items-center gap-1.5 text-sm text-[#155EEF] font-semibold hover:underline mt-0.5"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{selectedBooking.customer?.phone}</span>
                    </a>
                    {getBookingWhatsAppHref(selectedBooking) && (
                      <div className="pt-1.5 flex items-center gap-2">
                        <a
                          href={getBookingWhatsAppHref(selectedBooking)!}
                          target="_blank"
                          rel="noreferrer"
                          className="adm-btn adm-btn-success"
                        >
                          <WhatsAppIcon className="w-3.5 h-3.5" />
                          <span>WhatsApp Customer</span>
                        </a>
                      </div>
                    )}
                  </div>
                  <div className="pt-2 border-t border-slate-200 space-y-1">
                    <span className="text-slate-500 font-medium">Pickup Address:</span>
                    <p className="text-[#344054]">
                      {selectedBooking.address?.doorNo}, {selectedBooking.address?.street ? `${selectedBooking.address?.street}, ` : ""}
                      {selectedBooking.address?.area}, {selectedBooking.address?.city} - {selectedBooking.address?.pincode}
                    </p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="font-bold text-[#155EEF]">
                        Distance: {selectedBooking.distanceKm} KM
                      </span>
                      <a
                        href={`https://maps.google.com/maps?daddr=${selectedBooking.address?.latitude || 10.7868},${selectedBooking.address?.longitude || 78.7003}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-[#155EEF] font-bold hover:underline flex items-center gap-1"
                      >
                        <Navigation className="w-3 h-3" />
                        <span>Navigate ↗</span>
                      </a>
                    </div>
                  </div>
                </div>

                {/* 2. Device Details */}
                <div className="bg-[#f8fafc] p-4 rounded-2xl border border-slate-200 space-y-2.5">
                  <span className="text-xs font-bold text-slate-600  block">
                    Device Details
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-slate-500">Brand</span>
                      <p className="font-bold text-[#101828]">{selectedBooking.brand}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Model</span>
                      <p className="font-bold text-[#101828]">{selectedBooking.model}</p>
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">Reported Problem:</span>
                    <p className="font-bold text-[#101828] mt-0.5">
                      {selectedBooking.problemCategory}
                    </p>
                    <p className="text-[#344054] mt-1 bg-white p-2.5 rounded-xl border border-slate-200 leading-relaxed">
                      {selectedBooking.problemDescription}
                    </p>
                  </div>
                </div>

                {/* 3. Booking Details */}
                <div className="bg-[#f8fafc] p-4 rounded-2xl border border-slate-200 space-y-2">
                  <span className="text-xs font-bold text-slate-600  block">
                    Payment Details
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-slate-500">Pickup Fee</span>
                      <p className="font-bold text-[#101828]">{formatINR(selectedBooking.pickupFee)}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Payment Status</span>
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-bold ${
                          selectedBooking.pickupFeePaid
                            ? "bg-[#edfcf2] text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {selectedBooking.pickupFeePaid ? "PAID ONLINE" : "UNPAID"}
                      </span>
                    </div>
                    {selectedBooking.quotation && (
                      <div className="col-span-2 pt-2 border-t border-slate-200">
                        <span className="text-slate-500">Repair Estimate:</span>
                        <p className="font-mono font-bold text-sm text-[#101828]">
                          {formatINR(selectedBooking.quotation.totalAmount)}
                          <span className="ml-2 text-xs font-normal text-slate-600">
                            ({selectedBooking.quotation.isApproved === null ? "Approval Pending" : selectedBooking.quotation.isApproved ? "Approved by Customer" : "Declined by Customer"})
                          </span>
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* RIGHT SIDE: 4-STAGE OWNER PROCESS ACTIONS (7 cols) */}
              <div className="lg:col-span-7 space-y-4">
                {/* Current Stage Highlight */}
                <div className="p-4 bg-[#eff4ff] border border-[#d1e0ff] rounded-2xl flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-[#155EEF]  block">
                      Current Service Stage
                    </span>
                    <h4 className="text-base font-bold text-[#101828] mt-0.5">
                      {selectedBooking.status.replace(/_/g, " ")}
                    </h4>
                  </div>
                  {feedbackMsg && (
                    <span className="text-sm font-bold text-emerald-700 bg-[#edfcf2] px-3 py-1 rounded-full">
                      {feedbackMsg}
                    </span>
                  )}
                </div>

                {/* THE 4 OWNER PROCESS STAGES - CLEAR SEQUENTIAL BUTTONS */}
                <div className="space-y-3">
                  <h4 className="text-sm font-bold text-[#101828]">
                    Next step
                  </h4>

                  {/* STAGE 1: Service Orders (Order Intake) */}
                  <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#101828] flex items-center gap-1.5">
                        <span className="w-5 h-5 rounded-full bg-blue-100 text-[#155EEF] flex items-center justify-center text-xs">1</span>
                        Step 1: Service Intake
                      </span>
                      {["PENDING_PAYMENT", "PAYMENT_COMPLETED", "PICKUP_REQUESTED"].includes(selectedBooking.status) && (
                        <span className="text-xs font-bold text-[#155EEF] bg-[#eff4ff] px-2 py-0.5 rounded">Active Stage</span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={`tel:${selectedBooking.customer?.phone}`}
                        className="adm-btn adm-btn-secondary"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Call User (+91 {selectedBooking.customer?.phone})</span>
                      </a>
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() =>
                          handleQuickAction(
                            "PICKUP_ASSIGNED",
                            `Admin called +91 ${selectedBooking.customer?.phone} and accepted doorstep pickup.`
                          )
                        }
                        className="adm-btn adm-btn-success"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Confirm & Accept Pickup</span>
                      </button>
                      {selectedBooking.status !== "CANCELLED" && selectedBooking.status !== "DELIVERED" && (
                        <button
                          type="button"
                          disabled={updating}
                          onClick={() => {
                            setRejectionBooking(selectedBooking);
                            setSelectedReason(
                              selectedBooking.distanceKm > 20
                                ? REJECTION_REASONS[2]
                                : REJECTION_REASONS[0]
                            );
                          }}
                          className="adm-btn adm-btn-danger"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Reject Pickup</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* STAGE 2: Doorstep Pickup (Make Pickup) */}
                  <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#101828] flex items-center gap-1.5">
                        <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xs">2</span>
                        Step 2: Doorstep Pickup (Make Pickup)
                      </span>
                      {["PICKUP_ASSIGNED", "DEVICE_PICKED_UP", "RECEIVED_AT_SHOP"].includes(selectedBooking.status) && (
                        <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">Active Stage</span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => handleQuickAction("DEVICE_PICKED_UP", "Device safely collected from customer address.")}
                        className="adm-btn adm-btn-secondary"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-700" />
                        <span>Step 2A: Device Collected from Customer</span>
                      </button>
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => handleQuickAction("RECEIVED_AT_SHOP", "Device arrived at Mustafa Mobile workbench.")}
                        className="adm-btn adm-btn-secondary"
                      >
                        <MapPin className="w-3.5 h-3.5 text-amber-700" />
                        <span>Step 2B: Arrived at Shop Workbench</span>
                      </button>
                    </div>
                  </div>

                  {/* STAGE 3: Service & Repairs (Make Service) */}
                  <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#101828] flex items-center gap-1.5">
                        <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs">3</span>
                        Step 3: Service & Repairs (Make Service)
                      </span>
                      {[
                        "RECEIVED_AT_SHOP",
                        "UNDER_INSPECTION",
                        "REPAIR_ESTIMATE_PREPARED",
                        "AWAITING_CUSTOMER_APPROVAL",
                        "REPAIR_APPROVED",
                        "REPAIR_IN_PROGRESS",
                      ].includes(selectedBooking.status) && (
                        <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">Active Stage</span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => handleQuickAction("UNDER_INSPECTION", "Inspection & chip diagnosis commenced.")}
                        className="adm-btn adm-btn-secondary"
                      >
                        <Clock className="w-3.5 h-3.5 text-blue-600" />
                        <span>Start Inspection</span>
                      </button>

                      <Link
                        href={`/admin/repairs?bookingId=${selectedBooking.id}`}
                        className="adm-btn adm-btn-secondary"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Build Quotation (₹) ↗</span>
                      </Link>

                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => handleQuickAction("REPAIR_IN_PROGRESS", "Repair work commenced on workbench.")}
                        className="adm-btn adm-btn-secondary"
                      >
                        <Wrench className="w-3.5 h-3.5 text-blue-600" />
                        <span>Start Repair (In Progress)</span>
                      </button>

                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => handleQuickAction("REPAIR_COMPLETED", "Repair and 24-point testing completed successfully.")}
                        className="adm-btn adm-btn-secondary"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Mark Repair Completed ✓</span>
                      </button>
                    </div>
                  </div>

                  {/* STAGE 4: Return Delivery (Deliver the Product Again) */}
                  <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#101828] flex items-center gap-1.5">
                        <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs">4</span>
                        Step 4: Return Delivery (Deliver Product Again)
                      </span>
                      {[
                        "REPAIR_COMPLETED",
                        "READY_FOR_DELIVERY",
                        "DELIVERY_ASSIGNED",
                        "OUT_FOR_DELIVERY",
                        "DELIVERED",
                      ].includes(selectedBooking.status) && (
                        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Active Stage</span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => handleQuickAction("OUT_FOR_DELIVERY", "Dispatched for return delivery to customer.")}
                        className="adm-btn adm-btn-primary"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>Step 4A: Take Out for Delivery</span>
                      </button>

                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => handleQuickAction("DELIVERED", "Handed over to customer safely. Payment settled.")}
                        className="adm-btn adm-btn-success"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Step 4B: Hand Over & Mark Delivered ✓</span>
                      </button>
                    </div>
                  </div>

                  {/* REJECT PICKUP / CANCEL REQUEST OPTION */}
                  {selectedBooking.status !== "CANCELLED" && selectedBooking.status !== "DELIVERED" && (
                    <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-red-900 flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 text-red-600" />
                          <span>Reject Pickup / Cancel Request</span>
                        </span>
                        {selectedBooking.distanceKm > 20 && (
                          <span className="text-xs font-bold text-red-800 bg-red-100 px-2 py-0.5 rounded border border-red-300">
                            Exceeds 20 KM Limit
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-red-700 leading-relaxed">
                        Reject this request if location exceeds 20 KM, phone is defective beyond repair (e.g. motherboard dead), or number is fake/unreachable.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setRejectionBooking(selectedBooking);
                          setSelectedReason(
                            selectedBooking.distanceKm > 20
                              ? REJECTION_REASONS[0]
                              : REJECTION_REASONS[1]
                          );
                        }}
                        className="adm-btn adm-btn-destroy w-full"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject Pickup / Cancel Booking</span>
                      </button>
                    </div>
                  )}

                  {/* CANCELLED BOOKING: PICKUP FEE REFUND & PAYBACK CONTROLS */}
                  {selectedBooking.status === "CANCELLED" && (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 flex items-center gap-1.5 text-sm">
                          <IndianRupee className="w-4 h-4 text-[#155EEF]" />
                          <span>Pickup Fee & Refund Status</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-bold ${
                            selectedBooking.pickupFeePaid
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {selectedBooking.pickupFeePaid ? "Customer Paid Online ✓" : "Unpaid"}
                        </span>
                      </div>

                      {selectedBooking.pickupFeePaid ? (
                        (() => {
                          const pmt = (selectedBooking.payments || []).find(
                            (p: any) => p.paymentType === "PICKUP_FEE" || p.amount === selectedBooking.pickupFee
                          );
                          const ref =
                            pmt?.refunds?.[0] ||
                            (selectedBooking.payments || []).flatMap((p: any) => p.refunds || [])[0];
                          const isDone = ref?.status === "PROCESSED" || pmt?.status === "REFUNDED";

                          if (isDone) {
                            return (
                              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1.5 text-sm">
                                <div className="flex items-center justify-between font-bold text-emerald-950">
                                  <span className="flex items-center gap-1.5">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                    <span>Refund Completed</span>
                                  </span>
                                  <span className="font-mono text-sm">{formatINR(selectedBooking.pickupFee)}</span>
                                </div>
                                <p className="text-xs text-emerald-800">
                                  The customer has been paid back for this cancelled order.
                                </p>
                                <div className="pt-1 text-xs text-emerald-700 font-mono">
                                  {ref?.gatewayRefundId && <span>Reference: <strong>{ref.gatewayRefundId}</strong></span>}
                                  {ref?.processedAt && <span className="ml-2">• Processed {formatDate(ref.processedAt)}</span>}
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl space-y-2 text-sm">
                              <div className="flex items-center justify-between font-bold text-amber-950">
                                <span className="flex items-center gap-1.5">
                                  <Clock className="w-4 h-4 text-amber-600" />
                                  <span>Payback Pending ({formatINR(selectedBooking.pickupFee)})</span>
                                </span>
                                <span className="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-bold">
                                  2-3 Days SLA
                                </span>
                              </div>
                              <p className="text-xs text-amber-900 leading-relaxed">
                                Customer tracking page shows this will be returned in 2 to 3 working days. Use the payback button below to record the UPI / transaction reference once returned.
                              </p>
                              <div className="pt-1 flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => openPaybackModal(selectedBooking)}
                                  className="adm-btn adm-btn-primary flex-1"
                                >
                                  <IndianRupee className="w-3.5 h-3.5" />
                                  <span>Payback Customer Now ({formatINR(selectedBooking.pickupFee)})</span>
                                </button>
                                {selectedBooking.customer?.phone && (
                                  <a
                                    href={`https://wa.me/91${selectedBooking.customer.phone.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(
                                      `Hello ${selectedBooking.customer.name}, this is Mustafa Mobiles. Regarding your cancelled booking #${selectedBooking.bookingNumber}, we are processing your pickup fee refund of Rs. ${selectedBooking.pickupFee}. Please confirm your UPI ID or GPay number.`
                                    )}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="adm-btn adm-btn-secondary shrink-0"
                                    title="WhatsApp customer to get UPI ID"
                                  >
                                    <Phone className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>WhatsApp UPI</span>
                                  </a>
                                )}
                              </div>
                            </div>
                          );
                        })()
                      ) : (
                        <p className="text-sm text-slate-500">No pickup fee was paid by customer for this booking.</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Internal Inspection Notes */}
                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <label htmlFor="admin-bookings-internal-workbench-notes" className="field-label">
                    Internal Workbench Notes / Repair Log:
                  </label>
                  <textarea id="admin-bookings-internal-workbench-notes"
                    rows={2}
                    placeholder="Diagnosis observations, replaced parts, testing details..."
                    value={actionNotes}
                    onChange={(e) => setActionNotes(e.target.value)}
                    className="field py-3"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={updating || !actionNotes.trim()}
                      onClick={() => handleQuickAction(selectedBooking.status, actionNotes)}
                      className="adm-btn adm-btn-primary"
                    >
                      Save Note to Log
                    </button>
                  </div>
                </div>

                {/* Status Timeline History */}
                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <span className="text-sm font-bold text-[#101828] block">Activity History:</span>
                  <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                    {selectedBooking.statusHistory?.map((h: any) => (
                      <div key={h.id} className="p-2 bg-[#f8fafc] rounded-xl border border-slate-200 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#101828]">{h.title}</span>
                          <span className="text-xs text-slate-600">{formatDate(h.createdAt)}</span>
                        </div>
                        {h.comment && <p className="text-slate-600 mt-0.5">{h.comment}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= REJECTION & CANCELLATION MODAL ================= */}
      {rejectionBooking && (
        <div className="adm-overlay fixed inset-0 z-50 bg-navy-950/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="adm-dialog bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden border border-red-200">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-red-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-base leading-tight">Reject Pickup / Cancel Service</h3>
                  <p className="text-sm text-red-100">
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
            <div className="p-5 space-y-4 text-sm">
              {/* Highlight if > 20 KM */}
              {rejectionBooking.distanceKm > 20 && (
                <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    Pickup address is <strong>{rejectionBooking.distanceKm} KM</strong> away, which exceeds Mustafa Mobile's 20 KM doorstep coverage limit.
                  </span>
                </div>
              )}

              <div>
                <label className="field-label">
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
                        name="rejectionReason"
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
                <label htmlFor="admin-bookings-additional-notes" className="field-label">
                  Additional Notes (Visible on tracking page for customer):
                </label>
                <textarea id="admin-bookings-additional-notes"
                  rows={2}
                  value={rejectionNotes}
                  onChange={(e) => setRejectionNotes(e.target.value)}
                  placeholder="e.g. Please bring device directly to our shop at No. 5 Maraimalai Adigal St, Trichy."
                  className="field py-3"
                />
              </div>

              {/* Pickup Fee Refund Notice & Choice */}
              {rejectionBooking.pickupFeePaid && (
                <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-2xl space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-blue-950 flex items-center gap-1.5 text-sm">
                      <IndianRupee className="w-4 h-4 text-[#155EEF]" />
                      <span>Customer Paid Pickup Fee: {formatINR(rejectionBooking.pickupFee)}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-[#155EEF] text-white">
                      Online Payment Received
                    </span>
                  </div>

                  {/* Customer UPI fetched */}
                  {(() => {
                    const upi = resolveCustomerUpi(rejectionBooking);
                    return (
                      <div className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-blue-200">
                        <div>
                          <span className="text-xs  font-bold text-slate-500 block">
                            Customer UPI ID:
                          </span>
                          <span className="font-mono font-bold text-slate-900 text-sm">
                            {upi || "Not given. Ask the customer"}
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
                            className="adm-btn adm-btn-secondary"
                          >
                            <Copy className="w-3 h-3" />
                            <span>{copiedUpi ? "Copied!" : "Copy UPI"}</span>
                          </button>
                        )}
                      </div>
                    );
                  })()}
                  <div className="space-y-1.5 text-sm">
                    <label
                      className={`flex items-start gap-2 p-2.5 rounded-xl border cursor-pointer transition-all ${
                        refundChoice === "SCHEDULE"
                          ? "bg-white border-[#155EEF]"
                          : "bg-white/60 border-slate-200"
                      }`}
                    >
                      <input
                        type="radio"
                        name="refundAction"
                        checked={refundChoice === "SCHEDULE"}
                        onChange={() => setRefundChoice("SCHEDULE")}
                        className="mt-0.5 text-[#155EEF] focus:ring-[#155EEF]"
                      />
                      <div>
                        <p className="font-bold text-[#101828]">Schedule Return in 2 - 3 Working Days (Recommended)</p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Customer tracking page will show: <em>"Pickup fee of {formatINR(rejectionBooking.pickupFee)} will be returned within 2 - 3 working days"</em>. You can pay back anytime from the admin console.
                        </p>
                      </div>
                    </label>

                    <label
                      className={`flex items-start gap-2 p-2.5 rounded-xl border cursor-pointer transition-all ${
                        refundChoice === "INSTANT"
                          ? "bg-white border-[#155EEF]"
                          : "bg-white/60 border-slate-200"
                      }`}
                    >
                      <input
                        type="radio"
                        name="refundAction"
                        checked={refundChoice === "INSTANT"}
                        onChange={() => setRefundChoice("INSTANT")}
                        className="mt-0.5 text-[#155EEF] focus:ring-[#155EEF]"
                      />
                      <div>
                        <p className="font-bold text-[#101828]">Immediate Payback (Already Returned / Sending Now)</p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Mark as already refunded immediately with a reference or UPI transaction number.
                        </p>
                      </div>
                    </label>

                    {refundChoice === "INSTANT" && (
                      <div className="pt-1.5 pl-6">
                        <input
                          type="text"
                          value={instantRefundRef}
                          onChange={(e) => setInstantRefundRef(e.target.value)}
                          aria-label="Refund UTR or transaction reference (required)"
                          placeholder="UTR / transaction ID (required)"
                          className="field"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={submittingRejection}
                  onClick={() => setRejectionBooking(null)}
                  className="adm-btn adm-btn-secondary"
                >
                  Keep Booking
                </button>
                <button
                  type="button"
                  disabled={submittingRejection}
                  onClick={handleConfirmRejection}
                  className="adm-btn adm-btn-destroy"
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

      {/* ================= PAYBACK PICKUP FEE MODAL ================= */}
      {paybackBooking && (
        <div className="adm-overlay fixed inset-0 z-50 bg-navy-950/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="adm-dialog bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-200">
            {/* Header */}
            <div className="p-4 sm:p-5 bg-[#101828] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                  <IndianRupee className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base leading-tight">Payback Pickup Fee</h3>
                  <p className="text-sm text-slate-500">
                    Booking #{paybackBooking.bookingNumber} • {paybackBooking.customer?.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPaybackBooking(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <div className="p-5 space-y-4 text-sm">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-950">Refund Amount to Return:</span>
                  <span className="font-mono font-bold text-base text-amber-950">
                    {formatINR(paybackBooking.pickupFee)}
                  </span>
                </div>
                <p className="text-xs text-amber-800">
                  Customer: <strong>{paybackBooking.customer?.name}</strong> • Phone:{" "}
                  <strong>{paybackBooking.customer?.phone}</strong>
                </p>
              </div>

              {/* Fetched Customer UPI Section */}
              <div className="p-3.5 bg-blue-50 border-2 border-blue-200 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-[#155EEF]" />
                    Refund to this UPI ID:
                  </span>
                </div>

                <div className="flex items-center justify-between bg-white px-3.5 py-2 rounded-xl border border-blue-200">
                  <span className="font-mono font-bold text-sm text-[#101828] select-all">
                    {paybackCustomerUpi || resolveCustomerUpi(paybackBooking) || "Not given. Ask the customer"}
                  </span>
                  <button
                    type="button"
                    disabled={!(paybackCustomerUpi || resolveCustomerUpi(paybackBooking))}
                    onClick={() => {
                      const upi = paybackCustomerUpi || resolveCustomerUpi(paybackBooking);
                      if (typeof navigator !== "undefined" && navigator.clipboard) {
                        navigator.clipboard.writeText(upi);
                        setCopiedUpi(true);
                        setTimeout(() => setCopiedUpi(false), 2000);
                      }
                    }}
                    className="adm-btn adm-btn-secondary"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedUpi ? "Copied!" : "Copy UPI"}</span>
                  </button>
                </div>

                {/* 1-Click Launch UPI App (GPay/PhonePe) to Pay Back */}
                {(paybackCustomerUpi || resolveCustomerUpi(paybackBooking)) && (
                  <a
                    href={`upi://pay?pa=${encodeURIComponent(
                      paybackCustomerUpi || resolveCustomerUpi(paybackBooking)
                    )}&pn=${encodeURIComponent(
                      paybackBooking.customer?.name || "Customer"
                    )}&am=${encodeURIComponent(
                      paybackBooking.pickupFee.toString()
                    )}&cu=INR&tn=${encodeURIComponent(
                      `Pickup Fee Refund for Booking ${paybackBooking.bookingNumber}`
                    )}`}
                    className="adm-btn adm-btn-primary w-full"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open UPI App (GPay / PhonePe) to Pay {formatINR(paybackBooking.pickupFee)}</span>
                  </a>
                )}
              </div>

              <div>
                <label htmlFor="admin-bookings-customer-upi-id" className="field-label">
                  Customer UPI ID:
                </label>
                <input id="admin-bookings-customer-upi-id"
                  type="text"
                  value={paybackCustomerUpi}
                  onChange={(e) => setPaybackCustomerUpi(e.target.value)}
                  placeholder="Not given. Ask the customer for it"
                  className="field font-mono"
                />
              </div>

              <div>
                <label htmlFor="admin-bookings-payback--return-method" className="field-label">
                  Payback / Return Method:
                </label>
                <select id="admin-bookings-payback--return-method"
                  value={paybackMethod}
                  onChange={(e) => setPaybackMethod(e.target.value)}
                  className="field"
                >
                  <option value="UPI / GPay / PhonePe">UPI (GPay / PhonePe / Paytm)</option>
                  <option value="Direct Bank Transfer / IMPS">Direct Bank Transfer / IMPS</option>
                  <option value="Cash at Shop">Cash at Shop</option>
                  <option value="Original Gateway Refund">Original Gateway Refund</option>
                </select>
              </div>

              <div>
                <label htmlFor="admin-bookings-upi-utr--transaction-ref" className="field-label">
                  UPI UTR / Transaction Reference Number (Required):
                </label>
                <input id="admin-bookings-upi-utr--transaction-ref"
                  type="text"
                  value={paybackRefId}
                  onChange={(e) => setPaybackRefId(e.target.value)}
                  placeholder="e.g. 402819284712 or UPI-REF-001"
                  className="field font-mono"
                />
              </div>

              <div>
                <label htmlFor="admin-bookings-admin-notes" className="field-label">
                  Admin Notes (Optional):
                </label>
                <input id="admin-bookings-admin-notes"
                  type="text"
                  value={paybackNotes}
                  onChange={(e) => setPaybackNotes(e.target.value)}
                  placeholder="e.g. Sent to customer Google Pay on 9876543210"
                  className="field"
                />
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={submittingPayback}
                  onClick={() => setPaybackBooking(null)}
                  className="adm-btn adm-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submittingPayback}
                  onClick={handleProcessPayback}
                  className="adm-btn adm-btn-success"
                >
                  {submittingPayback ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>Confirm Payback Completed</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reset Operational Data Modal */}
      <ResetOperationalDataModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        onSuccess={() => fetchBookings()}
      />
    </div>
  );
}
