"use client";

import React, { useState, useEffect } from "react";
import { formatINR, formatDate } from "@/lib/utils";
import {
  ShoppingBag,
  Search,
  CheckCircle2,
  Printer,
  X,
  Loader2,
  Truck,
  Phone,
  Package,
  IndianRupee,
  AlertTriangle,
} from "lucide-react";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [statusVal, setStatusVal] = useState("");
  const [updating, setUpdating] = useState(false);
  const [actionOrderId, setActionOrderId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Refund payback modal state
  const [refundOrder, setRefundOrder] = useState<any>(null);
  const [refundUpi, setRefundUpi] = useState("");
  const [refundMethod, setRefundMethod] = useState("UPI / GPay / PhonePe");
  const [refundRefId, setRefundRefId] = useState("");
  const [refundNotes, setRefundNotes] = useState("");
  const [submittingRefund, setSubmittingRefund] = useState(false);

  const fetchOrders = () => {
    setLoading(true);
    fetch("/api/orders")
      .then((res) => res.json())
      .then((d) => setOrders(d.orders || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleQuickOrderAction = async (
    orderId: string,
    nextStatus: string,
    reason?: string
  ) => {
    setActionOrderId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, reason }),
      });
      if (res.ok) {
        fetchOrders();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActionOrderId(null);
    }
  };

  const handleUpdateStatus = async () => {
    if (!selectedOrder || !statusVal) return;
    setUpdating(true);
    try {
      const res = await fetch(`/api/orders/${selectedOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: statusVal }),
      });
      if (res.ok) {
        setSelectedOrder(null);
        fetchOrders();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setUpdating(false);
    }
  };

  const openRefundModal = (o: any) => {
    const pmt = (o.payments || []).find(
      (p: any) => p.status === "SUCCESS" || p.status === "REFUNDED"
    );
    const upi =
      pmt?.customerUpiId ||
      o.refunds?.[0]?.customerUpiId ||
      (o.customer?.phone ? `${o.customer.phone.replace(/\D/g, "")}@upi` : "");
    setRefundOrder(o);
    setRefundUpi(upi);
    setRefundRefId("");
    setRefundNotes(upi ? `Order refund to ${upi}` : "");
  };

  const handleProcessRefund = async () => {
    if (!refundOrder) return;
    setSubmittingRefund(true);
    try {
      const res = await fetch(`/api/orders/${refundOrder.id}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: refundOrder.totalAmount,
          method: refundMethod,
          refId: refundRefId.trim() || undefined,
          notes: refundNotes.trim() || undefined,
          customerUpiId: refundUpi.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to process refund");
      setRefundOrder(null);
      fetchOrders();
    } catch (err: any) {
      alert(err.message || "Failed to process refund.");
    } finally {
      setSubmittingRefund(false);
    }
  };

  const filteredOrders = orders.filter((o) => {
    const matchesSearch =
      o.orderNumber?.toLowerCase().includes(search.toLowerCase()) ||
      o.customer?.name?.toLowerCase().includes(search.toLowerCase()) ||
      o.customer?.phone?.includes(search);
    if (!matchesSearch) return false;
    if (statusFilter === "ALL") return true;
    if (statusFilter === "REFUNDS") {
      return ["CANCELLED", "REFUND_INITIATED", "REFUNDED"].includes(o.status);
    }
    return o.status === statusFilter;
  });

  const awaitingCallCount = orders.filter((o) => o.status === "PAYMENT_COMPLETED").length;
  const refundPendingCount = orders.filter((o) => o.status === "REFUND_INITIATED").length;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PAYMENT_COMPLETED":
        return "bg-amber-50 text-amber-800 border-amber-200";
      case "ORDER_CONFIRMED":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "PACKED":
      case "READY_FOR_PICKUP":
        return "bg-indigo-50 text-indigo-700 border-indigo-200";
      case "OUT_FOR_DELIVERY":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "DELIVERED":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "REFUND_INITIATED":
        return "bg-amber-50 text-amber-800 border-amber-300";
      case "CANCELLED":
      case "REFUNDED":
        return "bg-red-50 text-red-700 border-red-200";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  const formatOrderStatus = (status: string) => {
    if (status === "PAYMENT_COMPLETED") return "CALL & CONFIRM ORDER";
    if (status === "REFUND_INITIATED") return "REFUND PENDING";
    return status.replace(/_/g, " ");
  };

  const hasPaidPayment = (o: any) =>
    (o.payments || []).some((p: any) => p.status === "SUCCESS");

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Product Purchase Orders
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Call customers to confirm product delivery before placing orders, manage dispatch, and process cancellation refunds.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchOrders()}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 shadow-xs w-max"
        >
          <Loader2 className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#155EEF]" : ""}`} />
          <span>Refresh Orders</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="Search by order ref, customer name, mobile..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-4 py-2.5 pl-10 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#155EEF] shadow-xs"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: "ALL", label: "All Orders" },
            {
              id: "PAYMENT_COMPLETED",
              label: awaitingCallCount > 0 ? `Awaiting Call (${awaitingCallCount})` : "Awaiting Call",
            },
            { id: "ORDER_CONFIRMED", label: "Confirmed" },
            { id: "PACKED", label: "Packed" },
            { id: "OUT_FOR_DELIVERY", label: "Out for Delivery" },
            { id: "DELIVERED", label: "Delivered" },
            {
              id: "REFUNDS",
              label: refundPendingCount > 0 ? `Cancelled / Refunds (${refundPendingCount})` : "Cancelled / Refunds",
            },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shadow-xs ${
                statusFilter === tab.id
                  ? "bg-[#155EEF] text-white"
                  : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table / Cards */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#155EEF]" />
            <p className="text-xs mt-2">Loading product orders...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-16 text-center text-slate-400 space-y-2">
            <ShoppingBag className="w-10 h-10 mx-auto text-slate-300 stroke-[1.5]" />
            <p className="font-bold text-slate-700 text-sm">No product orders found</p>
            <p className="text-xs text-slate-500">New orders placed by customers will appear here.</p>
          </div>
        ) : (
          <div>
            {/* MOBILE ORDERS VIEW (Cards) */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredOrders.map((o) => (
                <div key={o.id} className="p-4 space-y-3 bg-white">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-xs text-slate-900">
                        {o.orderNumber}
                      </span>
                      <span className="text-[10px] text-slate-500 ml-2">
                        {formatDate(o.createdAt)}
                      </span>
                    </div>
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadge(
                        o.status
                      )}`}
                    >
                      {formatOrderStatus(o.status)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{o.customer?.name}</p>
                      <p className="text-[11px] text-slate-500">{o.customer?.phone}</p>
                    </div>
                    <a
                      href={`tel:${o.customer?.phone}`}
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 font-bold text-xs flex items-center gap-1 border border-emerald-200"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call</span>
                    </a>
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <span className="text-slate-600">
                      {o.items?.length || 0} item{(o.items?.length || 0) > 1 ? "s" : ""} •{" "}
                      {o.deliveryType === "STORE_PICKUP" ? "Store Pickup" : "Doorstep Delivery"}
                      {o.deliveryFee > 0 ? ` (incl. ₹${o.deliveryFee} del.)` : ""}
                    </span>
                    <span className="font-black text-slate-900 text-sm">
                      {formatINR(o.totalAmount)}
                    </span>
                  </div>

                  {/* Call & Confirm Actions for Paid Orders */}
                  {o.status === "PAYMENT_COMPLETED" && (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                      <p className="text-[11px] font-bold text-amber-900">
                        Call +91 {o.customer?.phone} to confirm delivery, then accept or reject:
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={actionOrderId === o.id}
                          onClick={() => handleQuickOrderAction(o.id, "ORDER_CONFIRMED")}
                          className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Confirm Order</span>
                        </button>
                        <button
                          type="button"
                          disabled={actionOrderId === o.id}
                          onClick={() =>
                            handleQuickOrderAction(
                              o.id,
                              "CANCELLED",
                              "Rejected by admin after confirmation call"
                            )
                          }
                          className="py-2 px-3 rounded-xl border border-red-200 bg-red-50 text-red-700 font-bold text-xs flex items-center justify-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Refund Button */}
                  {(o.status === "REFUND_INITIATED" ||
                    (o.status === "CANCELLED" && hasPaidPayment(o))) && (
                    <button
                      type="button"
                      onClick={() => openRefundModal(o)}
                      className="w-full py-2.5 px-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs"
                    >
                      <IndianRupee className="w-3.5 h-3.5" />
                      <span>Process Refund ({formatINR(o.totalAmount)})</span>
                    </button>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOrder(o);
                        setStatusVal(o.status);
                      }}
                      className="w-full py-2.5 px-3 bg-[#155EEF] hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl font-bold text-xs shadow-xs text-center"
                    >
                      Manage Order
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* DESKTOP TABLE VIEW */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200 font-bold">
                  <tr>
                    <th className="p-4">Order Ref #</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Fulfillment</th>
                    <th className="p-4">Items Summary</th>
                    <th className="p-4">Total Amount</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Date</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-4 font-mono font-bold text-slate-900">{o.orderNumber}</td>
                      <td className="p-4">
                        <p className="font-bold text-slate-900">{o.customer?.name || "Customer"}</p>
                        <p className="text-[11px] text-slate-500 font-mono mt-0.5">{o.customer?.phone}</p>
                      </td>
                      <td className="p-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          {o.deliveryType === "STORE_PICKUP" ? (
                            <>Store Pickup</>
                          ) : (
                            <>
                              <Truck className="w-3 h-3 text-[#155EEF]" /> 20 KM Delivery
                            </>
                          )}
                        </span>
                      </td>
                      <td className="p-4 font-medium text-slate-700">
                        {o.items?.length || 0} item{(o.items?.length || 0) > 1 ? "s" : ""}
                      </td>
                      <td className="p-4">
                        <span className="font-black text-slate-900 text-sm block">
                          {formatINR(o.totalAmount)}
                        </span>
                        {o.deliveryFee > 0 && (
                          <span className="text-[10px] text-slate-500">
                            incl. {formatINR(o.deliveryFee)} delivery
                          </span>
                        )}
                      </td>
                      <td className="p-4">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold border ${getStatusBadge(
                            o.status
                          )}`}
                        >
                          {formatOrderStatus(o.status)}
                        </span>
                      </td>
                      <td className="p-4 text-[11px] text-slate-500">{formatDate(o.createdAt)}</td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {o.status === "PAYMENT_COMPLETED" && (
                            <>
                              <a
                                href={`tel:${o.customer?.phone}`}
                                className="px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-xs inline-flex items-center gap-1"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                <span>Call</span>
                              </a>
                              <button
                                type="button"
                                disabled={actionOrderId === o.id}
                                onClick={() => handleQuickOrderAction(o.id, "ORDER_CONFIRMED")}
                                className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Confirm</span>
                              </button>
                            </>
                          )}

                          {(o.status === "REFUND_INITIATED" ||
                            (o.status === "CANCELLED" && hasPaidPayment(o))) && (
                            <button
                              type="button"
                              onClick={() => openRefundModal(o)}
                              className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs inline-flex items-center gap-1"
                            >
                              <IndianRupee className="w-3.5 h-3.5" />
                              <span>Refund</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedOrder(o);
                              setStatusVal(o.status);
                            }}
                            className="px-3.5 py-1.5 bg-[#155EEF] hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-xs transition-colors"
                          >
                            Manage
                          </button>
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

      {/* Order Manage Drawer / Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className="bg-white border-0 sm:border sm:border-slate-200 rounded-t-3xl sm:rounded-3xl w-full max-h-[92dvh] sm:h-auto max-w-lg p-5 sm:p-6 space-y-4 text-xs shadow-xl overflow-y-auto animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Manage Order #{selectedOrder.orderNumber}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {formatDate(selectedOrder.createdAt)} • {formatINR(selectedOrder.totalAmount)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer & Address Details */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 text-sm">{selectedOrder.customer?.name}</span>
                <a
                  href={`tel:${selectedOrder.customer?.phone}`}
                  className="inline-flex items-center gap-1 font-bold text-[#155EEF] hover:underline"
                >
                  <Phone className="w-3.5 h-3.5" /> +91 {selectedOrder.customer?.phone}
                </a>
              </div>

              {selectedOrder.address ? (
                <div className="text-slate-600 text-xs pt-1 border-t border-slate-200/60">
                  <p className="font-semibold text-slate-800">Delivery Destination:</p>
                  <p>
                    {selectedOrder.address.doorNo}, {selectedOrder.address.street},{" "}
                    {selectedOrder.address.area}, {selectedOrder.address.city} - {selectedOrder.address.pincode}
                  </p>
                </div>
              ) : (
                <div className="text-slate-600 text-xs pt-1 border-t border-slate-200/60">
                  <p className="font-semibold text-slate-800">Fulfillment:</p>
                  <p className="text-emerald-700 font-bold">In-Shop Counter Pickup</p>
                </div>
              )}
            </div>

            {/* Pricing Breakdown */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span className="font-bold text-slate-900">{formatINR(selectedOrder.subtotal)}</span>
              </div>
              {selectedOrder.discount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Discount</span>
                  <span>-{formatINR(selectedOrder.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Delivery Charge</span>
                <span className="font-bold text-slate-900">
                  {selectedOrder.deliveryFee > 0 ? formatINR(selectedOrder.deliveryFee) : "FREE"}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5 font-black text-slate-900">
                <span>Total</span>
                <span>{formatINR(selectedOrder.totalAmount)}</span>
              </div>
            </div>

            {/* Status Update Dropdown */}
            <div className="space-y-1.5">
              <label className="block text-slate-700 font-bold">Update Order Status</label>
              <select
                value={statusVal}
                onChange={(e) => setStatusVal(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-semibold focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              >
                <option value="PENDING_PAYMENT">Pending Payment</option>
                <option value="PAYMENT_COMPLETED">Payment Completed (Awaiting Call)</option>
                <option value="ORDER_CONFIRMED">Order Confirmed &amp; Placed</option>
                <option value="PROCESSING">Processing / Sourcing</option>
                <option value="PACKED">Packed &amp; Ready</option>
                <option value="READY_FOR_PICKUP">Ready for In-Store Pickup</option>
                <option value="OUT_FOR_DELIVERY">Out for Doorstep Delivery</option>
                <option value="DELIVERED">Delivered to Customer</option>
                <option value="CANCELLED">Cancelled</option>
                <option value="REFUND_INITIATED">Refund Initiated</option>
                <option value="REFUNDED">Refund Completed</option>
              </select>
            </div>

            {/* Items summary */}
            <div className="border border-slate-200 rounded-2xl p-3.5 bg-white space-y-2">
              <p className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-[#155EEF]" />
                Purchased Items ({selectedOrder.items?.length || 0}):
              </p>
              <div className="divide-y divide-slate-100 max-h-40 overflow-y-auto pr-1">
                {selectedOrder.items?.map((it: any) => (
                  <div key={it.id} className="py-1.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-slate-800">{it.productName}</p>
                      <p className="text-[10px] text-slate-500">Qty: {it.quantity}</p>
                    </div>
                    <span className="font-bold text-slate-900">{formatINR(it.total)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-between items-center pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl font-bold flex items-center gap-1.5 transition-colors"
              >
                <Printer className="w-4 h-4" />
                Print Invoice
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl font-bold"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleUpdateStatus}
                  disabled={updating}
                  className="px-5 py-2 bg-[#155EEF] hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-colors"
                >
                  {updating ? "Saving..." : "Save Status"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Order Refund Modal */}
      {refundOrder && (
        <div className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-md p-5 sm:p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Process Order Refund
                </h3>
                <p className="text-xs text-slate-500">
                  #{refundOrder.orderNumber} • {refundOrder.customer?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRefundOrder(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs">
              <span className="font-bold text-amber-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Refund Amount:
              </span>
              <span className="text-base font-black text-amber-950">
                {formatINR(refundOrder.totalAmount)}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Customer UPI ID</label>
                <input
                  type="text"
                  value={refundUpi}
                  onChange={(e) => setRefundUpi(e.target.value)}
                  placeholder="e.g. 9876543210@upi"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#155EEF]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Refund Method</label>
                <input
                  type="text"
                  value={refundMethod}
                  onChange={(e) => setRefundMethod(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#155EEF]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Transaction / UTR Reference
                </label>
                <input
                  type="text"
                  value={refundRefId}
                  onChange={(e) => setRefundRefId(e.target.value)}
                  placeholder="Optional UTR / transaction reference"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#155EEF]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Refund Notes</label>
                <input
                  type="text"
                  value={refundNotes}
                  onChange={(e) => setRefundNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#155EEF]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setRefundOrder(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submittingRefund}
                onClick={handleProcessRefund}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 disabled:opacity-50"
              >
                {submittingRefund ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark Refund Completed</span>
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
