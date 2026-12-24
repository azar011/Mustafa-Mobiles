"use client";

import React, { useState, useEffect } from "react";
import { AdminTitle, SearchField, StatusChip, Loading, EmptyState } from "@/components/admin/ui";
import { formatINR } from "@/lib/utils";
import { RotateCw, X } from "lucide-react";

export default function AdminInventoryPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [adjustingId, setAdjustingId] = useState<string | null>(null);
  const [newStockVal, setNewStockVal] = useState("");
  const [search, setSearch] = useState("");

  const loadStock = () => {
    setLoading(true);
    fetch("/api/products")
      .then((res) => res.json())
      .then((d) => setProducts(d.products || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStock();
  }, []);

  const handleUpdateStock = async (productId: string) => {
    if (!newStockVal) return;
    try {
      const res = await fetch(`/api/products/${productId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock: Number(newStockVal) }),
      });
      if (res.ok) {
        setAdjustingId(null);
        setNewStockVal("");
        loadStock();
      } else {
        alert((await res.json().catch(() => null))?.error || "Could not update the stock.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filtered = products.filter(
    (p) =>
      p.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.sku?.toLowerCase().includes(search.toLowerCase()) ||
      p.brand?.toLowerCase().includes(search.toLowerCase())
  );

  const criticalCount = products.filter((p) => p.stock < 5).length;
  const lowCount = products.filter((p) => p.stock >= 5 && p.stock < 15).length;
  const optimalCount = products.filter((p) => p.stock >= 15).length;

  return (
    <div className="space-y-5">
      <AdminTitle title="Inventory" sub="Product levels, low stock and quick quantity adjustments.">
        <button type="button" onClick={loadStock} className="adm-btn adm-btn-secondary">
          <RotateCw className={`h-4 w-4 ${loading ? "animate-spin text-primary" : ""}`} />
          Refresh stock
        </button>
      </AdminTitle>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-y border-slate-200 py-3 sm:grid-cols-4">
        {[
          { label: "Critical reorder", value: criticalCount, note: "Less than 5 units", cls: criticalCount ? "text-red-700" : "text-navy-900" },
          { label: "Low stock", value: lowCount, note: "5 - 14 units", cls: lowCount ? "text-amber-700" : "text-navy-900" },
          { label: "Optimal stock", value: optimalCount, note: "15+ units", cls: "text-emerald-700" },
          { label: "Total SKUs", value: products.length, note: "Tracked items in catalog", cls: "text-navy-900" },
        ].map((x) => (
          <div key={x.label}>
            <dt className="text-sm font-semibold text-slate-700">{x.label}</dt>
            <dd className={`tabular text-3xl font-extrabold ${x.cls}`}>{x.value}</dd>
            <dd className="text-xs text-slate-600">{x.note}</dd>
          </div>
        ))}
      </dl>

      <SearchField label="Filter inventory" placeholder="Name, brand or SKU" value={search} onChange={setSearch} />

      {loading ? (
        <Loading text="Checking inventory levels..." />
      ) : filtered.length === 0 ? (
        <EmptyState title="No inventory records found" />
      ) : (
        <table className="adm-table">
          <thead>
            <tr>
              <th>SKU</th>
              <th>Product</th>
              <th>Brand</th>
              <th>Unit price</th>
              <th>Stock</th>
              <th>Status</th>
              <th className="text-right">Adjust</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id}>
                <td data-label="SKU" className="break-all font-mono text-xs text-slate-600">{p.sku}</td>
                <td>
                  <p className="font-bold text-navy-900">{p.name}</p>
                  <p className="w-full text-xs text-slate-600">{p.category?.name}</p>
                </td>
                <td data-label="Brand">{p.brand}</td>
                <td data-label="Unit price" className="tabular">{formatINR(p.sellingPrice)}</td>
                <td data-label="Stock" className="tabular text-base font-bold text-navy-900">{p.stock} units</td>
                <td data-label="Status">
                  {p.stock < 5 ? (
                    <StatusChip tone="red">Critical low</StatusChip>
                  ) : p.stock < 15 ? (
                    <StatusChip tone="amber">Low stock</StatusChip>
                  ) : (
                    <StatusChip tone="green">Optimal stock</StatusChip>
                  )}
                </td>
                <td className="md:text-right">
                  {adjustingId === p.id ? (
                    <div className="flex w-full items-center justify-end gap-2">
                      <input type="number" autoFocus aria-label={`New stock for ${p.name}`} placeholder="Units" value={newStockVal} onChange={(e) => setNewStockVal(e.target.value)} className="h-11 w-24 rounded-lg border border-slate-300 px-3 text-base font-bold text-navy-900 focus:outline-none focus:ring-2 focus:ring-primary" />
                      <button type="button" onClick={() => handleUpdateStock(p.id)} className="adm-btn adm-btn-primary">Save</button>
                      <button type="button" aria-label="Cancel" onClick={() => setAdjustingId(null)} className="flex h-11 w-11 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => { setAdjustingId(p.id); setNewStockVal(String(p.stock)); }} className="adm-btn adm-btn-secondary ml-auto">
                      Adjust
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
