"use client";

import React, { useState, useEffect } from "react";
import { AdminTitle, Loading, EmptyState } from "@/components/admin/ui";
import { formatINR, formatDate } from "@/lib/utils";
import { Plus, X } from "lucide-react";

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState("");
  const [minOrderAmount, setMinOrderAmount] = useState("0");
  const [endDate, setEndDate] = useState("2028-12-31");
  const [saving, setSaving] = useState(false);

  const loadCoupons = () => {
    setLoading(true);
    fetch("/api/coupons")
      .then((res) => res.json())
      .then((d) => setCoupons(d.coupons || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          description,
          discountType,
          discountValue: Number(discountValue),
          minOrderAmount: Number(minOrderAmount),
          endDate,
        }),
      });
      if (res.ok) {
        setCode("");
        setDescription("");
        setModalOpen(false);
        loadCoupons();
      } else {
        alert((await res.json().catch(() => null))?.error || "Could not save. Please try again.");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <AdminTitle title="Coupons" sub="Create discount codes for smartphone sales and repair services.">
        <button type="button" onClick={() => setModalOpen(true)} className="adm-btn adm-btn-primary">
          <Plus className="h-4 w-4" />
          Create coupon
        </button>
      </AdminTitle>

      {loading ? (
        <Loading />
      ) : coupons.length === 0 ? (
        <EmptyState title="No coupons yet" />
      ) : (
        <table className="adm-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Discount</th>
              <th>Description</th>
              <th>Min order</th>
              <th>Used</th>
            </tr>
          </thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="font-mono text-base font-bold text-primary md:text-sm">{c.code}</td>
                <td data-label="Discount" className="tabular font-bold text-navy-900">{c.discountType === "PERCENTAGE" ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`}</td>
                <td data-label="Description">{c.description || "Special offer discount"}</td>
                <td data-label="Min order" className="tabular">{formatINR(c.minOrderAmount)}</td>
                <td data-label="Used" className="tabular">{c.usedCount} times</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {modalOpen && (
        <div className="adm-overlay fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="coupon-title" className="adm-dialog w-full max-w-md space-y-4 rounded-2xl bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 id="coupon-title" className="text-lg font-bold text-navy-900">Create new coupon</h2>
              <button type="button" aria-label="Close" onClick={() => setModalOpen(false)} className="flex h-11 w-11 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateCoupon} className="space-y-3">
              <div>
                <label htmlFor="cp-code" className="field-label">Coupon code *</label>
                <input id="cp-code" type="text" required placeholder="e.g. FESTIVE20" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="field font-mono uppercase" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="cp-type" className="field-label">Discount type</label>
                  <select id="cp-type" value={discountType} onChange={(e) => setDiscountType(e.target.value)} className="field">
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED">Fixed (₹)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="cp-value" className="field-label">Value *</label>
                  <input id="cp-value" type="number" required value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} className="field" />
                </div>
              </div>
              <div>
                <label htmlFor="cp-min" className="field-label">Minimum order amount (₹)</label>
                <input id="cp-min" type="number" value={minOrderAmount} onChange={(e) => setMinOrderAmount(e.target.value)} className="field" />
              </div>
              <div>
                <label htmlFor="cp-end" className="field-label">Expiry date</label>
                <input id="cp-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="field" />
              </div>
              <button type="submit" disabled={saving} className="adm-btn adm-btn-primary w-full">{saving ? "Saving..." : "Save coupon"}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
