"use client";

import React, { useState, useEffect } from "react";
import { formatINR, formatDate } from "@/lib/utils";
import { CreditCard, IndianRupee, CheckCircle2, AlertCircle, Loader2, Search, Filter } from "lucide-react";

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");

  useEffect(() => {
    fetch("/api/payments")
      .then((res) => res.json())
      .then((d) => setPayments(d.payments || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = payments.filter((p) => {
    const matchesSearch =
      p.paymentNumber?.toLowerCase().includes(search.toLowerCase()) ||
      p.gatewayOrderId?.toLowerCase().includes(search.toLowerCase()) ||
      p.booking?.bookingNumber?.toLowerCase().includes(search.toLowerCase()) ||
      p.order?.orderNumber?.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === "ALL" || p.paymentType === typeFilter;
    return matchesSearch && matchesType;
  });

  const totalCollected = payments
    .filter((p) => p.status === "SUCCESS")
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Payment Transactions Ledger</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Complete audit trail of ₹1 pickup fees, service repairs, and product orders settled via UPI & Gateway.
          </p>
        </div>

        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
            ₹
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-emerald-800">Total Settled Volume</p>
            <p className="text-lg font-black text-emerald-900">{formatINR(totalCollected)}</p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="Search by transaction ID, ref #, or booking number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-4 py-2.5 pl-10 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#155EEF] shadow-xs"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: "ALL", label: "All Payments" },
            { id: "PICKUP_FEE", label: "Pickup Fees (₹1)" },
            { id: "SERVICE_CHARGE", label: "Repair Charges" },
            { id: "PRODUCT_ORDER", label: "Product Orders" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTypeFilter(tab.id)}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shadow-xs ${
                typeFilter === tab.id
                  ? "bg-[#155EEF] text-white"
                  : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#155EEF]" />
            <p className="text-xs mt-2">Loading transactions...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-slate-400 space-y-2">
            <CreditCard className="w-10 h-10 mx-auto text-slate-300 stroke-[1.5]" />
            <p className="font-bold text-slate-700 text-sm">No transactions found</p>
            <p className="text-xs text-slate-500">Payments made for service bookings and orders will show here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200 font-bold">
                <tr>
                  <th className="p-4">Payment Ref #</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Payment VPA / Account</th>
                  <th className="p-4">Method</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Linked Reference</th>
                  <th className="p-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-4 font-mono font-bold text-slate-900">{p.paymentNumber}</td>
                    <td className="p-4">
                      <span className="inline-block px-2.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-bold text-[10px] text-slate-700">
                        {p.paymentType?.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="p-4 font-black text-slate-900 text-sm">{formatINR(p.amount)}</td>
                    <td className="p-4 text-slate-600 font-mono text-[11px]">
                      {p.gatewayOrderId || "azar1823@slc (CUB)"}
                    </td>
                    <td className="p-4 font-bold text-slate-800">{p.method || "UPI Intent"}</td>
                    <td className="p-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          p.status === "SUCCESS"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="p-4 font-mono font-bold text-[#155EEF]">
                      {p.booking?.bookingNumber || p.order?.orderNumber || "-"}
                    </td>
                    <td className="p-4 text-[11px] text-slate-500">{formatDate(p.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
