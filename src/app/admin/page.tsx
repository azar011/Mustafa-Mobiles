"use client";

import React, { useState, useEffect } from "react";
import { formatINR, formatDate } from "@/lib/utils";
import Link from "next/link";
import {
  IndianRupee,
  ShoppingBag,
  Wrench,
  Truck,
  CheckCircle2,
  Clock,
  ArrowRight,
  Loader2,
  AlertCircle,
  FileText,
  Send,
  Boxes,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
  Layers,
  RotateCcw,
} from "lucide-react";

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
    return (
      <div className="py-24 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#155EEF] mx-auto" />
        <p className="text-xs text-[#667085] mt-2">Loading Mustafa Mobile Console...</p>
      </div>
    );
  }

  const m = data?.metrics || {};
  const recentBookings = data?.recentBookings || [];
  const recentOrders = data?.recentOrders || [];
  const recentPayments = data?.recentPayments || [];

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-black text-[#101828] tracking-tight">
            Owner Management Console
          </h1>
          <p className="text-xs text-[#667085] mt-0.5">
            Real-time overview of mobile repairs, doorstep pickups, and sales.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/admin/services"
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#101828] font-bold text-xs border border-slate-200 shadow-xs flex items-center gap-1.5 transition-colors"
          >
            <Layers className="w-3.5 h-3.5 text-[#155EEF]" />
            <span>Manage Services</span>
          </Link>
          <Link
            href="/admin/repairs"
            className="px-4 py-2 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs shadow-xs flex items-center gap-1.5 transition-colors"
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Repair Workbench</span>
          </Link>
          <Link
            href="/admin/pickup"
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#101828] font-bold text-xs border border-slate-200 shadow-xs flex items-center gap-1.5 transition-colors"
          >
            <Truck className="w-3.5 h-3.5 text-[#155EEF]" />
            <span>Pickup Queue</span>
          </Link>
        </div>
      </div>

      {/* 6 SUMMARY CARDS (Exactly as requested) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* 1. Today's Revenue */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#667085]">
            <span>Today's Revenue</span>
            <div className="w-7 h-7 rounded-lg bg-[#edfcf2] text-[#12B76A] flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-[#101828]">
            {formatINR(m.todayRevenue || 0)}
          </div>
          <span className="text-[10px] text-[#12B76A] font-medium block">
            Direct UPI & Cards
          </span>
        </div>

        {/* 2. New Service Requests */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#667085]">
            <span>New Requests</span>
            <div className="w-7 h-7 rounded-lg bg-[#eff4ff] text-[#155EEF] flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-[#101828]">
            {m.newServiceRequests || 0}
          </div>
          <Link href="/admin/bookings" className="text-[10px] text-[#155EEF] font-semibold hover:underline block">
            View bookings →
          </Link>
        </div>

        {/* 3. Devices Awaiting Inspection */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#667085]">
            <span>Awaiting Inspection</span>
            <div className="w-7 h-7 rounded-lg bg-[#fef6ee] text-[#F79009] flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-[#101828]">
            {m.awaitingInspection || 0}
          </div>
          <Link href="/admin/repairs" className="text-[10px] text-[#F79009] font-semibold hover:underline block">
            Inspect now →
          </Link>
        </div>

        {/* 4. Repairs In Progress */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#667085]">
            <span>In Progress</span>
            <div className="w-7 h-7 rounded-lg bg-[#eff4ff] text-[#155EEF] flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-[#101828]">
            {m.repairsInProgress || 0}
          </div>
          <span className="text-[10px] text-[#667085] font-medium block">
            At repair bench
          </span>
        </div>

        {/* 5. Ready for Delivery */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#667085]">
            <span>Ready for Delivery</span>
            <div className="w-7 h-7 rounded-lg bg-[#edfcf2] text-[#12B76A] flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-[#101828]">
            {m.readyForDelivery || 0}
          </div>
          <Link href="/admin/delivery" className="text-[10px] text-[#12B76A] font-semibold hover:underline block">
            Dispatch Delivery →
          </Link>
        </div>

        {/* 6. Pending Product Orders */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#667085]">
            <span>Pending Orders</span>
            <div className="w-7 h-7 rounded-lg bg-[#eff4ff] text-[#155EEF] flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-[#101828]">
            {m.pendingProductOrders || 0}
          </div>
          <Link href="/admin/orders" className="text-[10px] text-[#155EEF] font-semibold hover:underline block">
            Process orders →
          </Link>
        </div>
      </div>

      {/* TODAY'S WORK - Clean Task-Oriented List */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#eff4ff] text-[#155EEF] flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#101828]">Today's Work Queue</h2>
              <p className="text-xs text-[#667085]">Action items requiring your immediate attention.</p>
            </div>
          </div>
          <span className="text-xs font-bold text-[#155EEF] bg-[#eff4ff] px-2.5 py-1 rounded-md">
            Owner Tasks
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {/* Item 1: New pickup requests */}
          <Link
            href="/admin/pickup"
            className="p-4 rounded-2xl border border-slate-200 hover:border-[#155EEF] hover:bg-[#eff4ff]/20 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#F79009] flex items-center justify-center font-bold">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#101828] group-hover:text-[#155EEF] block">
                  New Pickup Requests
                </span>
                <span className="text-[11px] text-[#667085]">
                  {m.pendingPickups || 0} devices awaiting collection
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
          </Link>

          {/* Item 2: Devices awaiting inspection */}
          <Link
            href="/admin/repairs"
            className="p-4 rounded-2xl border border-slate-200 hover:border-[#155EEF] hover:bg-[#eff4ff]/20 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#155EEF] flex items-center justify-center font-bold">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#101828] group-hover:text-[#155EEF] block">
                  Awaiting Inspection
                </span>
                <span className="text-[11px] text-[#667085]">
                  {m.awaitingInspection || 0} devices received at shop
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
          </Link>

          {/* Item 3: Quotations awaiting customer approval */}
          <Link
            href="/admin/repairs"
            className="p-4 rounded-2xl border border-slate-200 hover:border-[#155EEF] hover:bg-[#eff4ff]/20 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#101828] group-hover:text-[#155EEF] block">
                  Quotations Awaiting Approval
                </span>
                <span className="text-[11px] text-[#667085]">
                  {m.quotationsAwaitingApproval || 0} estimates sent to customers
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
          </Link>

          {/* Item 4: Approved repairs */}
          <Link
            href="/admin/repairs"
            className="p-4 rounded-2xl border border-slate-200 hover:border-[#155EEF] hover:bg-[#eff4ff]/20 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#12B76A] flex items-center justify-center font-bold">
                <Wrench className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#101828] group-hover:text-[#155EEF] block">
                  Approved Repairs
                </span>
                <span className="text-[11px] text-[#667085]">
                  {m.repairsInProgress || 0} repairs ready to work on
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
          </Link>

          {/* Item 5: Completed repairs awaiting delivery */}
          <Link
            href="/admin/pickup"
            className="p-4 rounded-2xl border border-slate-200 hover:border-[#155EEF] hover:bg-[#eff4ff]/20 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
                <Send className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#101828] group-hover:text-[#155EEF] block">
                  Completed Repairs
                </span>
                <span className="text-[11px] text-[#667085]">
                  {m.readyForDelivery || 0} ready for return delivery
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
          </Link>

          {/* Item 6: Product orders awaiting processing */}
          <Link
            href="/admin/orders"
            className="p-4 rounded-2xl border border-slate-200 hover:border-[#155EEF] hover:bg-[#eff4ff]/20 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#101828] group-hover:text-[#155EEF] block">
                  Product Orders
                </span>
                <span className="text-[11px] text-[#667085]">
                  {m.pendingProductOrders || 0} orders to pack & dispatch
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>

      {/* RECENT ACTIVITY: Bookings, Payments, Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Service Bookings */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-[#101828]">Recent Service Bookings</h3>
            <Link href="/admin/bookings" className="text-xs font-semibold text-[#155EEF] hover:underline">
              View all →
            </Link>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {recentBookings.map((b: any) => (
              <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[#101828]">{b.bookingNumber}</span>
                    <span className="px-2 py-0.5 rounded-md bg-[#eff4ff] text-[#155EEF] text-[10px] font-bold">
                      {b.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="text-[#667085] mt-0.5 truncate">
                    {b.customer?.name} • {b.brand} {b.model}
                  </p>
                </div>
                <Link
                  href="/admin/bookings"
                  className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-[#101828] shrink-0"
                >
                  Manage
                </Link>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Verified Payments */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-[#101828]">Recent Payments Settled</h3>
            <Link href="/admin/payments" className="text-xs font-semibold text-[#155EEF] hover:underline">
              View all →
            </Link>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {recentPayments.map((p: any) => (
              <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#101828]">{formatINR(p.amount)}</span>
                    <span className="px-2 py-0.5 rounded-md bg-[#edfcf2] text-[#12B76A] text-[10px] font-bold">
                      {p.method}
                    </span>
                  </div>
                  <p className="text-[#667085] mt-0.5 truncate font-mono text-[11px]">
                    {p.gatewayPaymentId || p.transactionId || "Direct Settlement"}
                  </p>
                </div>
                <span className="text-[11px] text-[#667085] shrink-0">
                  {formatDate(p.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Settings & Reset Shortcut */}
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 text-slate-700">
          <div className="w-8 h-8 rounded-xl bg-slate-200/80 flex items-center justify-center shrink-0">
            <RotateCcw className="w-4 h-4 text-slate-600" />
          </div>
          <p>
            <strong className="text-slate-900">Need to start fresh?</strong> You can clear operational orders, bookings, and deliveries while keeping all customer accounts and logins intact.
          </p>
        </div>
        <Link
          href="/admin/settings"
          className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-bold text-xs shrink-0 inline-flex items-center gap-1.5 transition-colors shadow-xs"
        >
          <span>Go to Reset Console</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
