"use client";

import React, { useState, useEffect } from "react";
import { AdminTitle, Loading, StatusChip } from "@/components/admin/ui";
import { formatINR, formatDate } from "@/lib/utils";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

export default function AdminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/overview")
      .then((res) => res.json())
      .then((d) => setData(d))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <Loading text="Loading today's work..." />;
  }

  const m = data?.metrics || {};
  const recentBookings = data?.recentBookings || [];
  const recentOrders = data?.recentOrders || [];
  const recentPayments = data?.recentPayments || [];

  const queues = [
    { label: "New service requests", note: "View bookings", count: m.newServiceRequests || 0, href: "/admin/bookings" },
    { label: "New pickup requests", note: "Devices awaiting collection", count: m.pendingPickups || 0, href: "/admin/pickup" },
    { label: "Awaiting inspection", note: "Devices received at shop", count: m.awaitingInspection || 0, href: "/admin/repairs" },
    { label: "Quotations awaiting approval", note: "Estimates sent to customers", count: m.quotationsAwaitingApproval || 0, href: "/admin/repairs" },
    { label: "Repairs in progress", note: "Approved repairs at the bench", count: m.repairsInProgress || 0, href: "/admin/repairs" },
    { label: "Ready for delivery", note: "Completed repairs to return", count: m.readyForDelivery || 0, href: "/admin/delivery" },
    { label: "Product orders", note: "Orders to pack and dispatch", count: m.pendingProductOrders || 0, href: "/admin/orders" },
  ];

  return (
    <div className="space-y-8">
      <AdminTitle title="Today" sub="Repairs, doorstep pickups and sales.">
        <Link href="/admin/repairs" className="adm-btn adm-btn-primary">Repair workbench</Link>
        <Link href="/admin/pickup" className="adm-btn adm-btn-secondary">Pickup queue</Link>
        <Link href="/admin/services" className="adm-btn adm-btn-secondary">Manage services</Link>
      </AdminTitle>

      <p className="flex flex-wrap items-baseline gap-x-3 rounded-2xl bg-navy-950 px-4 py-4 text-white">
        <span className="text-sm text-slate-300">Today&apos;s revenue</span>
        <span className="tabular font-display text-3xl font-extrabold">{formatINR(m.todayRevenue || 0)}</span>
        <span className="text-sm text-slate-300">Direct UPI &amp; cards</span>
      </p>

      <section aria-labelledby="queue-title" className="ruled">
        <h2 id="queue-title" className="text-lg font-bold text-navy-900">Needs your action</h2>
        <ul className="mt-2 grid md:grid-cols-2 md:gap-x-8">
          {queues.map((q, i) => (
            <li key={q.label} className="rise border-b border-slate-200" style={{ "--i": i } as React.CSSProperties}>
              <Link href={q.href} className="group flex min-h-16 items-center gap-4 py-2">
                <span className={`tabular w-14 shrink-0 font-display text-3xl font-extrabold ${q.count ? "text-primary" : "text-slate-500"}`}>
                  {q.count}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-base ${q.count ? "font-bold text-navy-900" : "font-medium text-slate-600"}`}>{q.label}</span>
                  <span className="block text-sm text-slate-600">{q.note}</span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-slate-500 transition-transform group-hover:translate-x-1" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 [&>*]:min-w-0">
        <section className="ruled">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-navy-900">Recent service bookings</h2>
            <Link href="/admin/bookings" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline">View all</Link>
          </div>
          <ul className="divide-y divide-slate-200">
            {recentBookings.map((b: any) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="tabular text-sm font-bold text-navy-900">{b.bookingNumber}</span>
                    <StatusChip status={b.status} />
                  </div>
                  <p className="mt-0.5 truncate text-sm text-slate-600">{b.customer?.name} • {b.brand} {b.model}</p>
                </div>
                <Link href="/admin/bookings" className="adm-btn adm-btn-secondary shrink-0">Manage</Link>
              </li>
            ))}
          </ul>
          {recentBookings.length === 0 && <p className="py-4 text-sm text-slate-600">No bookings yet.</p>}
        </section>

        <section className="ruled">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-navy-900">Recent payments settled</h2>
            <Link href="/admin/payments" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline">View all</Link>
          </div>
          <ul className="divide-y divide-slate-200">
            {recentPayments.map((p: any) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="flex items-baseline gap-2">
                    <span className="tabular text-base font-bold text-navy-900">{formatINR(p.amount)}</span>
                    <span className="text-sm font-medium text-slate-600">{p.method}</span>
                  </p>
                  <p className="mt-0.5 truncate font-mono text-xs text-slate-600">{p.gatewayPaymentId || p.transactionId || "Direct Settlement"}</p>
                </div>
                <span className="shrink-0 text-sm text-slate-600">{formatDate(p.createdAt)}</span>
              </li>
            ))}
          </ul>
          {recentPayments.length === 0 && <p className="py-4 text-sm text-slate-600">No payments yet.</p>}
        </section>
      </div>

      <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-600">
          <strong className="text-navy-900">Need to start fresh?</strong> You can clear operational orders, bookings, and deliveries while keeping all customer accounts and logins intact.
        </p>
        <Link href="/admin/settings" className="adm-btn adm-btn-secondary shrink-0">Go to Reset Console</Link>
      </div>
    </div>
  );
}
