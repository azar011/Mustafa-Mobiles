"use client";

import React, { useState, useEffect } from "react";
import { formatDate } from "@/lib/utils";
import { Users, Phone, Mail, Loader2, Search, ExternalLink, Wrench, ShoppingBag } from "lucide-react";

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/admin/reports?type=customers")
      .then((res) => res.json())
      .then((d) => setCustomers(d.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = customers.filter(
    (c) =>
      c.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.phone?.includes(search) ||
      c.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Customer Directory</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Clients registered through mobile service bookings and online smartphone/accessory orders.
          </p>
        </div>

        <div className="text-right">
          <p className="text-xs text-slate-500 font-bold">Total Clients</p>
          <p className="text-xl font-black text-slate-900">{customers.length}</p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <input
          type="text"
          placeholder="Search by customer name, phone number, email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full px-4 py-2.5 pl-10 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#155EEF] shadow-xs"
        />
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#155EEF]" />
            <p className="text-xs mt-2">Loading customer profiles...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-slate-400 space-y-2">
            <Users className="w-10 h-10 mx-auto text-slate-300 stroke-[1.5]" />
            <p className="font-bold text-slate-700 text-sm">No customers found</p>
            <p className="text-xs text-slate-500">Customers will be listed as they book repairs or purchase products.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200 font-bold">
                <tr>
                  <th className="p-4">Customer Name</th>
                  <th className="p-4">Mobile Phone</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Repairs Booked</th>
                  <th className="p-4">Product Orders</th>
                  <th className="p-4">Registered Date</th>
                  <th className="p-4 text-right">Contact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-4">
                      <p className="font-bold text-slate-900">{c.name}</p>
                    </td>
                    <td className="p-4 font-mono font-bold text-slate-900">+91 {c.phone}</td>
                    <td className="p-4 text-slate-500">{c.email || "-"}</td>
                    <td className="p-4">
                      <span className="inline-flex items-center gap-1 font-bold text-slate-800">
                        <Wrench className="w-3.5 h-3.5 text-[#155EEF]" />
                        {c._count?.serviceBookings || 0}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="inline-flex items-center gap-1 font-bold text-slate-800">
                        <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
                        {c._count?.productOrders || 0}
                      </span>
                    </td>
                    <td className="p-4 text-[11px] text-slate-500">{formatDate(c.createdAt)}</td>
                    <td className="p-4 text-right space-x-2">
                      <a
                        href={`tel:${c.phone}`}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] inline-flex items-center gap-1 transition-colors"
                      >
                        <Phone className="w-3 h-3 text-[#155EEF]" /> Call
                      </a>
                      <a
                        href={`https://wa.me/91${c.phone.replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[11px] inline-flex items-center gap-1 border border-emerald-200 transition-colors"
                      >
                        WhatsApp
                      </a>
                    </td>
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
