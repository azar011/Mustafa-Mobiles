"use client";

import React, { useState, useEffect } from "react";
import { formatINR, formatDate } from "@/lib/utils";
import {
  RotateCw,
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
import { AdminTitle, SearchField, FilterTabs, StatusChip, Loading, EmptyState } from "@/components/admin/ui";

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
      } else {
        alert((await res.json().catch(() => null))?.error || "Could not update the order.");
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
      } else {
        alert((await res.json().catch(() => null))?.error || "Could not update the order.");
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
      "";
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

  const formatOrderStatus = (status: string) => {
    if (status === "PAYMENT_COMPLETED") return "CALL & CONFIRM ORDER";
    if (status === "REFUND_INITIATED") return "REFUND PENDING";
    return status.replace(/_/g, " ");
  };

  const hasPaidPayment = (o: any) =>
    (o.payments || []).some((p: any) => p.status === "SUCCESS");

  return (
    <div className="space-y-6">
      <AdminTitle title="Product orders" sub="Call customers to confirm delivery before placing orders, manage dispatch, and process cancellation refunds.">
        <button type="button" onClick={() => fetchOrders()} className="adm-btn adm-btn-secondary">
          <RotateCw className={`w-4 h-4 ${loading ? "animate-spin text-primary" : ""}`} />
          Refresh orders
        </button>
      </AdminTitle>

      <div className="space-y-3">
        <FilterTabs
          value={statusFilter}
          onChange={setStatusFilter}
          tabs={[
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
          ]}
        />
        <SearchField label="Search orders" placeholder="Order ref, customer name, mobile" value={search} onChange={setSearch} />
      </div>

      {/* Orders Table / Cards */}
      <div>
        {loading ? (
          <Loading text="Loading product orders..." />
        ) : filteredOrders.length === 0 ? (
          <EmptyState title="No product orders found">New orders placed by customers will appear here.</EmptyState>
        ) : (
          <div>
            {/* MOBILE ORDERS VIEW (Cards) */}
            <div className="md:hidden divide-y divide-slate-300 border-t-2 border-navy-900">
              {filteredOrders.map((o) => (
                <div key={o.id} className="rise space-y-2.5 py-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-sm text-slate-900">
                        {o.orderNumber}
                      </span>
                      <span className="text-xs text-slate-500 ml-2">
                        {formatDate(o.createdAt)}
                      </span>
                    </div>
                    <StatusChip status={formatOrderStatus(o.status)} />
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <div>
                      <p className="font-bold text-slate-900">{o.customer?.name}</p>
                      <p className="text-xs text-slate-500">{o.customer?.phone}</p>
                    </div>
                    <a
                      href={`tel:${o.customer?.phone}`}
                      className="adm-btn adm-btn-secondary"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call</span>
                    </a>
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-sm">
                    <span className="text-slate-600">
                      {o.items?.length || 0} item{(o.items?.length || 0) > 1 ? "s" : ""} •{" "}
                      {o.deliveryType === "STORE_PICKUP" ? "Store Pickup" : "Doorstep Delivery"}
                      {o.deliveryFee > 0 ? ` (incl. ₹${o.deliveryFee} del.)` : ""}
                    </span>
                    <span className="font-bold text-slate-900 text-sm">
                      {formatINR(o.totalAmount)}
                    </span>
                  </div>

                  {/* Call & Confirm Actions for Paid Orders */}
                  {o.status === "PAYMENT_COMPLETED" && (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                      <p className="text-xs font-bold text-amber-900">
                        Call +91 {o.customer?.phone} to confirm delivery, then accept or reject:
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={actionOrderId === o.id}
                          onClick={() => handleQuickOrderAction(o.id, "ORDER_CONFIRMED")}
                          className="adm-btn adm-btn-success"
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
                          className="adm-btn adm-btn-danger"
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
                      className="adm-btn adm-btn-primary w-full"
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
                      className="adm-btn adm-btn-primary w-full"
                    >
                      Manage Order
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* DESKTOP TABLE VIEW */}
            <div className="hidden md:block overflow-x-auto">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Order Ref #</th>
                    <th>Customer</th>
                    <th>Fulfillment</th>
                    <th>Items Summary</th>
                    <th>Total Amount</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="font-mono font-bold text-slate-900">{o.orderNumber}</td>
                      <td data-label="Customer">
                        <p className="font-bold text-slate-900">{o.customer?.name || "Customer"}</p>
                        <p className="text-xs text-slate-500 font-mono mt-0.5">{o.customer?.phone}</p>
                      </td>
                      <td data-label="Fulfillment">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          {o.deliveryType === "STORE_PICKUP" ? (
                            <>Store Pickup</>
                          ) : (
                            <>
                              <Truck className="w-3 h-3 text-[#155EEF]" /> 20 KM Delivery
                            </>
                          )}
                        </span>
                      </td>
                      <td data-label="Items Summary" className="font-medium text-slate-700">
                        {o.items?.length || 0} item{(o.items?.length || 0) > 1 ? "s" : ""}
                      </td>
                      <td data-label="Total Amount">
                        <span className="font-bold text-slate-900 text-sm block">
                          {formatINR(o.totalAmount)}
                        </span>
                        {o.deliveryFee > 0 && (
                          <span className="text-xs text-slate-500">
                            incl. {formatINR(o.deliveryFee)} delivery
                          </span>
                        )}
                      </td>
                      <td data-label="Status">
                        <StatusChip status={formatOrderStatus(o.status)} />
                      </td>
                      <td data-label="Date" className="text-xs text-slate-500">{formatDate(o.createdAt)}</td>
                      <td className="md:text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {o.status === "PAYMENT_COMPLETED" && (
                            <>
                              <a
                                href={`tel:${o.customer?.phone}`}
                                className="adm-btn adm-btn-secondary"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                <span>Call</span>
                              </a>
                              <button
                                type="button"
                                disabled={actionOrderId === o.id}
                                onClick={() => handleQuickOrderAction(o.id, "ORDER_CONFIRMED")}
                                className="adm-btn adm-btn-success"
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
                              className="adm-btn adm-btn-primary"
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
                            className="adm-btn adm-btn-primary"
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
        <div className="adm-overlay fixed inset-0 z-[60] bg-navy-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className="adm-dialog bg-white border-0 sm:border sm:border-slate-200 rounded-t-3xl sm:rounded-2xl w-full max-h-[92dvh] sm:h-auto max-w-lg p-5 sm:p-6 space-y-4 text-sm shadow-xl overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Manage Order #{selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  {formatDate(selectedOrder.createdAt)} • {formatINR(selectedOrder.totalAmount)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 text-slate-500 hover:text-slate-700 rounded-lg"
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
                <div className="text-slate-600 text-sm pt-1 border-t border-slate-200/60">
                  <p className="font-semibold text-slate-800">Delivery Destination:</p>
                  <p>
                    {selectedOrder.address.doorNo}, {selectedOrder.address.street},{" "}
                    {selectedOrder.address.area}, {selectedOrder.address.city} - {selectedOrder.address.pincode}
                  </p>
                </div>
              ) : (
                <div className="text-slate-600 text-sm pt-1 border-t border-slate-200/60">
                  <p className="font-semibold text-slate-800">Fulfillment:</p>
                  <p className="text-emerald-700 font-bold">In-Shop Counter Pickup</p>
                </div>
              )}
            </div>

            {/* Pricing Breakdown */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-sm">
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
              <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold text-slate-900">
                <span>Total</span>
                <span>{formatINR(selectedOrder.totalAmount)}</span>
              </div>
            </div>

            {/* Status Update Dropdown */}
            <div className="space-y-1.5">
              <label htmlFor="admin-orders-update-order-status" className="field-label">Update Order Status</label>
              <select id="admin-orders-update-order-status"
                value={statusVal}
                onChange={(e) => setStatusVal(e.target.value)}
                className="field"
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
              <p className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-[#155EEF]" />
                Purchased Items ({selectedOrder.items?.length || 0}):
              </p>
              <div className="divide-y divide-slate-100 max-h-40 overflow-y-auto pr-1">
                {selectedOrder.items?.map((it: any) => (
                  <div key={it.id} className="py-1.5 flex items-center justify-between text-sm">
                    <div>
                      <p className="font-bold text-slate-800">{it.productName}</p>
                      <p className="text-xs text-slate-500">Qty: {it.quantity}</p>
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
                className="adm-btn adm-btn-secondary"
              >
                <Printer className="w-4 h-4" />
                Print Invoice
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="adm-btn adm-btn-secondary"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleUpdateStatus}
                  disabled={updating}
                  className="adm-btn adm-btn-primary"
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
        <div className="adm-overlay fixed inset-0 z-[70] bg-navy-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="adm-dialog bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md p-5 sm:p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Process Order Refund
                </h3>
                <p className="text-sm text-slate-500">
                  #{refundOrder.orderNumber} • {refundOrder.customer?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRefundOrder(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between text-sm">
              <span className="font-bold text-amber-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Refund Amount:
              </span>
              <span className="text-base font-bold text-amber-950">
                {formatINR(refundOrder.totalAmount)}
              </span>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label htmlFor="admin-orders-customer-upi-id" className="field-label">Customer UPI ID</label>
                <input id="admin-orders-customer-upi-id"
                  type="text"
                  value={refundUpi}
                  onChange={(e) => setRefundUpi(e.target.value)}
                  placeholder="Not given. Ask the customer for it"
                  className="field font-mono"
                />
              </div>
              <div>
                <label htmlFor="admin-orders-refund-method" className="field-label">Refund Method</label>
                <input id="admin-orders-refund-method"
                  type="text"
                  value={refundMethod}
                  onChange={(e) => setRefundMethod(e.target.value)}
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="admin-orders-transaction--utr-referen" className="field-label">
                  Transaction / UTR Reference
                </label>
                <input id="admin-orders-transaction--utr-referen"
                  type="text"
                  value={refundRefId}
                  onChange={(e) => setRefundRefId(e.target.value)}
                  placeholder="Required, e.g. 402819284712"
                  className="field font-mono"
                />
              </div>
              <div>
                <label htmlFor="admin-orders-refund-notes" className="field-label">Refund Notes</label>
                <input id="admin-orders-refund-notes"
                  type="text"
                  value={refundNotes}
                  onChange={(e) => setRefundNotes(e.target.value)}
                  className="field"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setRefundOrder(null)}
                className="adm-btn adm-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submittingRefund}
                onClick={handleProcessRefund}
                className="adm-btn adm-btn-success"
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
