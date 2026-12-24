"use client";

import React, { useState, useEffect } from "react";
import { AdminTitle, SearchField, FilterTabs, StatusChip, Loading, EmptyState } from "@/components/admin/ui";
import { formatINR, formatDate } from "@/lib/utils";

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");

  const [reviewing, setReviewing] = useState<string | null>(null);

  const loadPayments = () =>
    fetch("/api/payments")
      .then((res) => res.json())
      .then((d) => setPayments(d.payments || []))
      .catch(console.error)
      .finally(() => setLoading(false));

  useEffect(() => {
    loadPayments();
  }, []);

  const review = async (p: any, action: "approve" | "reject") => {
    const question =
      action === "approve"
        ? `Did you see ${formatINR(p.amount)} with UTR ${p.gatewayPaymentId} in the bank? Approve only if yes.`
        : `Reject UTR ${p.gatewayPaymentId}? The customer will be told the payment was not found.`;
    if (!window.confirm(question)) return;
    setReviewing(p.id);
    const res = await fetch(`/api/payments/${p.id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (!res.ok) alert((await res.json()).error || "Could not update this payment.");
    await loadPayments();
    setReviewing(null);
  };

  const needsReview = (p: any) => p.status === "PENDING" && Boolean(p.gatewayPaymentId);
  const toVerify = payments.filter(needsReview).length;

  const filtered = payments.filter((p) => {
    const matchesSearch =
      p.paymentNumber?.toLowerCase().includes(search.toLowerCase()) ||
      p.gatewayPaymentId?.includes(search) ||
      p.booking?.bookingNumber?.toLowerCase().includes(search.toLowerCase()) ||
      p.order?.orderNumber?.toLowerCase().includes(search.toLowerCase());
    const matchesType =
      typeFilter === "ALL" || (typeFilter === "TO_VERIFY" ? needsReview(p) : p.paymentType === typeFilter);
    return matchesSearch && matchesType;
  });

  const totalCollected = payments
    .filter((p) => p.status === "SUCCESS")
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  return (
    <div className="space-y-5">
      <AdminTitle title="Payments" sub="UPI payments for pickup fees, repairs and orders. Check the bank before you approve.">
        <p className="text-sm text-slate-600">Total settled <span className="tabular ml-1 text-2xl font-extrabold text-emerald-700">{formatINR(totalCollected)}</span></p>
      </AdminTitle>

      <FilterTabs
        value={typeFilter}
        onChange={setTypeFilter}
        tabs={[
          { id: "ALL", label: "All payments" },
          { id: "TO_VERIFY", label: `To verify (${toVerify})` },
          { id: "PICKUP_FEE", label: "Pickup fees" },
          { id: "SERVICE_CHARGE", label: "Repair charges" },
          { id: "PRODUCT_ORDER", label: "Product orders" },
        ]}
      />
      <SearchField label="Search payments" placeholder="UTR, ref # or booking number" value={search} onChange={setSearch} />

      {loading ? (
        <Loading text="Loading transactions..." />
      ) : filtered.length === 0 ? (
        <EmptyState title="No transactions found">Payments made for service bookings and orders will show here.</EmptyState>
      ) : (
        <div className="md:overflow-x-auto">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Payment ref</th>
                <th>Type</th>
                <th>Amount</th>
                <th>UTR / reference</th>
                <th>Method</th>
                <th>Status</th>
                <th>Linked to</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td data-label="Payment ref" className="tabular font-semibold text-navy-900">{p.paymentNumber}</td>
                  <td data-label="Type">{p.paymentType?.replace(/_/g, " ")}</td>
                  <td data-label="Amount" className="tabular text-base font-bold text-navy-900">{formatINR(p.amount)}</td>
                  <td data-label="UTR" className="break-all font-mono text-xs">{p.gatewayPaymentId || "-"}</td>
                  <td data-label="Method">{p.method || "-"}</td>
                  <td data-label="Status">
                    <StatusChip status={needsReview(p) ? "TO VERIFY" : p.status} tone={p.status === "SUCCESS" ? "green" : undefined} />
                    {needsReview(p) && (
                      <div className="mt-2 flex w-full justify-end gap-2 md:justify-start">
                        <button type="button" disabled={reviewing === p.id} onClick={() => review(p, "approve")} className="adm-btn adm-btn-success">Approve</button>
                        <button type="button" disabled={reviewing === p.id} onClick={() => review(p, "reject")} className="adm-btn adm-btn-danger">Reject</button>
                      </div>
                    )}
                  </td>
                  <td data-label="Linked to" className="tabular font-semibold text-primary">{p.booking?.bookingNumber || p.order?.orderNumber || "-"}</td>
                  <td data-label="Date">{formatDate(p.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
