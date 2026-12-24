"use client";

import React, { useState, useEffect } from "react";
import { AdminTitle, SearchField, Loading, EmptyState } from "@/components/admin/ui";
import { formatDate } from "@/lib/utils";
import { Phone } from "lucide-react";

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const resetPin = async (phone: string, name: string) => {
    if (!window.confirm(`Reset the PIN for ${name} (+91 ${phone})? Do this only if they asked from that number.`)) return;
    const res = await fetch("/api/admin/reset-pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
    });
    const data = await res.json();
    alert(res.ok ? `New PIN: ${data.pin}\nSend it only to +91 ${phone}. They sign in with it.` : data.error);
  };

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
    <div className="space-y-5">
      <AdminTitle title="Customers" sub="Clients registered through mobile service bookings and online smartphone/accessory orders.">
        <p className="text-sm text-slate-600">Total clients <span className="tabular ml-1 text-2xl font-extrabold text-navy-900">{customers.length}</span></p>
      </AdminTitle>

      <SearchField label="Search customers" placeholder="Name, phone or email" value={search} onChange={setSearch} />

      {loading ? (
        <Loading text="Loading customer profiles..." />
      ) : filtered.length === 0 ? (
        <EmptyState title="No customers found">Customers will be listed as they book repairs or purchase products.</EmptyState>
      ) : (
        <table className="adm-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Mobile</th>
              <th>Email</th>
              <th>Repairs booked</th>
              <th>Product orders</th>
              <th>Registered</th>
              <th className="text-right">Contact</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id}>
                <td className="text-base font-bold text-navy-900 md:text-sm">{c.name}</td>
                <td data-label="Mobile" className="tabular font-semibold text-navy-900">+91 {c.phone}</td>
                <td data-label="Email" className="break-all">{c.email || "-"}</td>
                <td data-label="Repairs booked" className="tabular">{c._count?.serviceBookings || 0}</td>
                <td data-label="Product orders" className="tabular">{c._count?.productOrders || 0}</td>
                <td data-label="Registered">{formatDate(c.createdAt)}</td>
                <td>
                  <div className="flex flex-wrap gap-2 pt-1 md:justify-end md:pt-0">
                    <a href={`tel:${c.phone}`} className="adm-btn adm-btn-secondary"><Phone className="h-4 w-4" /> Call</a>
                    <a href={`https://wa.me/91${c.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="adm-btn adm-btn-secondary">WhatsApp</a>
                    <button type="button" onClick={() => resetPin(c.phone, c.name)} className="adm-btn adm-btn-secondary">Reset PIN</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
