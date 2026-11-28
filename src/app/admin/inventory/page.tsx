"use client";

import React, { useState, useEffect } from "react";
import { formatINR } from "@/lib/utils";
import {
  Boxes,
  AlertTriangle,
  CheckCircle2,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  Loader2,
  Package,
  Layers,
} from "lucide-react";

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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Inventory & Stock Tracking</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor product levels, receive low stock alerts, and perform instant quantity adjustments.
          </p>
        </div>

        <button
          type="button"
          onClick={loadStock}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 shadow-xs w-max"
        >
          <Loader2 className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#155EEF]" : ""}`} />
          <span>Refresh Stock</span>
        </button>
      </div>

      {/* Stock Health Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total SKUs</p>
          <p className="text-2xl font-black text-slate-900">{products.length}</p>
          <p className="text-[10px] text-slate-400">Tracked items in catalog</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-emerald-200 shadow-xs space-y-1 bg-emerald-50/20">
          <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Optimal Stock</p>
          <p className="text-2xl font-black text-emerald-700">{optimalCount}</p>
          <p className="text-[10px] text-emerald-600">15+ units available</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-xs space-y-1 bg-amber-50/20">
          <p className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">Low Stock Warning</p>
          <p className="text-2xl font-black text-amber-700">{lowCount}</p>
          <p className="text-[10px] text-amber-600">5 - 14 units remaining</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-red-200 shadow-xs space-y-1 bg-red-50/20">
          <p className="text-[11px] font-bold text-red-700 uppercase tracking-wider">Critical Reorder</p>
          <p className="text-2xl font-black text-red-700">{criticalCount}</p>
          <p className="text-[10px] text-red-600">Less than 5 units</p>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative max-w-md">
        <input
          type="text"
          placeholder="Filter inventory by name, brand, SKU..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full px-4 py-2.5 pl-10 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#155EEF] shadow-xs"
        />
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
      </div>

      {/* Inventory Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#155EEF]" />
            <p className="text-xs mt-2">Checking inventory levels...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-slate-400 space-y-2">
            <Boxes className="w-10 h-10 mx-auto text-slate-300 stroke-[1.5]" />
            <p className="font-bold text-slate-700 text-sm">No inventory records found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200 font-bold">
                <tr>
                  <th className="p-4">SKU</th>
                  <th className="p-4">Product Name</th>
                  <th className="p-4">Brand</th>
                  <th className="p-4">Unit Price</th>
                  <th className="p-4">Current Stock</th>
                  <th className="p-4">Stock Status</th>
                  <th className="p-4 text-right">Quick Stock Adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-4 font-mono font-bold text-slate-500">{p.sku}</td>
                    <td className="p-4">
                      <p className="font-bold text-slate-900 line-clamp-1">{p.name}</p>
                      <p className="text-[10px] text-slate-400">{p.category?.name}</p>
                    </td>
                    <td className="p-4 font-medium text-slate-700">{p.brand}</td>
                    <td className="p-4 font-bold text-slate-900">{formatINR(p.sellingPrice)}</td>
                    <td className="p-4 font-black text-sm text-slate-900">{p.stock} units</td>
                    <td className="p-4">
                      {p.stock < 5 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 font-bold text-[10px]">
                          <AlertTriangle className="w-3 h-3" />
                          Critical Low
                        </span>
                      ) : p.stock < 15 ? (
                        <span className="inline-block px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-bold text-[10px]">
                          Low Stock
                        </span>
                      ) : (
                        <span className="inline-block px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                          Optimal Stock
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      {adjustingId === p.id ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <input
                            type="number"
                            autoFocus
                            placeholder="Units"
                            value={newStockVal}
                            onChange={(e) => setNewStockVal(e.target.value)}
                            className="w-20 px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 text-xs font-bold focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleUpdateStock(p.id)}
                            className="px-3 py-1.5 bg-[#155EEF] hover:bg-blue-700 rounded-lg text-white font-bold shadow-xs transition-colors"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setAdjustingId(null)}
                            className="px-2 py-1 text-slate-400 hover:text-slate-600 font-bold"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setAdjustingId(p.id);
                            setNewStockVal(String(p.stock));
                          }}
                          className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-xs transition-colors"
                        >
                          Adjust
                        </button>
                      )}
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
