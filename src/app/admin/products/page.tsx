"use client";

import React, { useState, useEffect } from "react";
import { formatINR } from "@/lib/utils";
import {
  Smartphone,
  Plus,
  Search,
  Edit,
  Trash2,
  X,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Sparkles,
  Tag,
} from "lucide-react";

const PRODUCT_PRESETS = [
  { label: "Smartphone", url: "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=800&auto=format&fit=crop&q=80" },
  { label: "Charger", url: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&auto=format&fit=crop&q=80" },
  { label: "Headphones", url: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80" },
  { label: "Earphones", url: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800&auto=format&fit=crop&q=80" },
  { label: "Powerbank", url: "https://images.unsplash.com/photo-1609592424109-dd9892f1b177?w=800&auto=format&fit=crop&q=80" },
  { label: "Phone Case", url: "https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=800&auto=format&fit=crop&q=80" },
];

export default function AdminProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);

  // Form fields
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [brand, setBrand] = useState("Apple");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [stock, setStock] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imgError, setImgError] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [warrantyInfo, setWarrantyInfo] = useState("1 Year Brand Warranty");

  const loadData = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        fetch(`/api/products?search=${encodeURIComponent(search)}`),
        fetch("/api/categories"),
      ]);
      const prodData = await prodRes.json();
      const catData = await catRes.json();
      setProducts(prodData.products || []);
      setCategories(catData.categories || []);
      if (catData.categories?.length > 0 && !categoryId) {
        setCategoryId(catData.categories[0].id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search]);

  const handleOpenModal = (prod: any = null) => {
    setImgError(false);
    if (prod) {
      setEditingProduct(prod);
      setName(prod.name);
      setSku(prod.sku);
      setBrand(prod.brand);
      setCategoryId(prod.categoryId);
      setDescription(prod.description);
      setSellingPrice(String(prod.sellingPrice));
      setOriginalPrice(String(prod.originalPrice));
      setStock(String(prod.stock));
      setImageUrl(prod.images?.[0]?.url || "");
      setIsFeatured(prod.isFeatured);
      setWarrantyInfo(prod.warrantyInfo || "1 Year Brand Warranty");
    } else {
      setEditingProduct(null);
      setName("");
      setSku(`MM-SKU-${Math.floor(1000 + Math.random() * 9000)}`);
      setBrand("Apple");
      setDescription("");
      setSellingPrice("");
      setOriginalPrice("");
      setStock("10");
      setImageUrl("https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=800&auto=format&fit=crop&q=80");
      setIsFeatured(false);
      setWarrantyInfo("1 Year Brand Warranty");
    }
    setModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        sku,
        brand,
        categoryId,
        description,
        sellingPrice: Number(sellingPrice),
        originalPrice: Number(originalPrice || sellingPrice),
        stock: Number(stock),
        imageUrl,
        isFeatured,
        warrantyInfo,
      };

      const url = editingProduct ? `/api/products/${editingProduct.id}` : "/api/products";
      const method = editingProduct ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Failed to save product");

      setModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.message || "Error saving product");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to deactivate this product?")) return;
    await fetch(`/api/products/${id}`, { method: "DELETE" });
    loadData();
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Product Catalog Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage smartphones, fast chargers, earphones, and mobile accessories.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleOpenModal()}
          className="px-4 py-2.5 rounded-xl bg-[#155EEF] hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Product</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex gap-4">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            placeholder="Search products by name, SKU, brand..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-4 py-2.5 pl-10 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#155EEF] shadow-xs"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#155EEF]" />
            <p className="text-xs mt-2">Loading products...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="py-16 text-center text-slate-400 space-y-2">
            <Smartphone className="w-10 h-10 mx-auto text-slate-300 stroke-[1.5]" />
            <p className="font-bold text-slate-700 text-sm">No products found</p>
            <p className="text-xs text-slate-500">Add smartphones and accessories to your shop catalog.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200 font-bold">
                <tr>
                  <th className="p-4">Product</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Brand</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Stock</th>
                  <th className="p-4">Featured</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-4 flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 p-1 shrink-0 overflow-hidden flex items-center justify-center">
                        <img
                          src={p.images?.[0]?.url || "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=300&auto=format&fit=crop&q=80"}
                          alt=""
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 line-clamp-1">{p.name}</p>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5">{p.sku}</p>
                      </div>
                    </td>
                    <td className="p-4 text-slate-700 font-medium">{p.category?.name}</td>
                    <td className="p-4 font-semibold text-slate-900">{p.brand}</td>
                    <td className="p-4">
                      <p className="font-black text-slate-900 text-sm">{formatINR(p.sellingPrice)}</p>
                      {p.originalPrice > p.sellingPrice && (
                        <p className="text-[10px] text-slate-400 line-through">
                          {formatINR(p.originalPrice)}
                        </p>
                      )}
                    </td>
                    <td className="p-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          p.stock < 5
                            ? "bg-red-50 text-red-700 border-red-200"
                            : p.stock < 15
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}
                      >
                        {p.stock} units
                      </span>
                    </td>
                    <td className="p-4">
                      {p.isFeatured ? (
                        <span className="inline-flex items-center gap-1 text-amber-600 font-bold text-[11px] bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                          <Sparkles className="w-3 h-3 fill-amber-500" /> Featured
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="p-4 text-right space-x-1.5">
                      <button
                        onClick={() => handleOpenModal(p)}
                        className="p-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
                        title="Edit Product"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(p.id)}
                        className="p-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                        title="Deactivate Product"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Product Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4 text-xs shadow-xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900">
                {editingProduct ? "Edit Product" : "Add New Product"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-slate-700 font-bold mb-1">Product Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. iPhone 15 Pro, 65W Fast Charger..."
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">SKU *</label>
                  <input
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-mono focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Brand *</label>
                  <input
                    type="text"
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Category *</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-semibold focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Stock Units *</label>
                  <input
                    type="number"
                    required
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Selling Price (₹ INR) *</label>
                  <input
                    type="number"
                    required
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-bold focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Original Price / MRP (₹)</label>
                  <input
                    type="number"
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                  />
                </div>

                <div className="col-span-2 space-y-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <label className="block text-slate-800 font-bold">Product Photograph Image URL</label>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => {
                      setImageUrl(e.target.value);
                      setImgError(false);
                    }}
                    placeholder="https://... (Cloudinary, Unsplash, or direct image URL)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                  />

                  {/* Preset Pills */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                      Quick Preset Images:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {PRODUCT_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setImageUrl(preset.url);
                            setImgError(false);
                          }}
                          className={`px-2 py-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer border ${
                            imageUrl === preset.url
                              ? "bg-[#155EEF] text-white border-[#155EEF]"
                              : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Live Image Preview Box */}
                  {imageUrl && (
                    <div className="mt-2 pt-2 border-t border-slate-200/80 flex items-center gap-3">
                      <div className="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0 p-1 flex items-center justify-center">
                        {!imgError ? (
                          <img
                            src={imageUrl}
                            alt="Preview"
                            onError={() => setImgError(true)}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-red-50 text-red-500 text-[9px] font-bold text-center">
                            Invalid URL
                          </div>
                        )}
                      </div>
                      <div className="space-y-0.5 text-[11px]">
                        <p className="font-bold text-slate-800 flex items-center gap-1">
                          {!imgError ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Live Product Preview Loaded
                            </>
                          ) : (
                            <span className="text-red-600">Failed to load preview</span>
                          )}
                        </p>
                        <p className="text-[10px] text-slate-500 line-clamp-1">{imageUrl}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="col-span-2">
                  <label className="block text-slate-700 font-bold mb-1">Description *</label>
                  <textarea
                    rows={3}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                  />
                </div>

                <div className="col-span-2 flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <input
                    type="checkbox"
                    id="featured"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="w-4 h-4 rounded text-[#155EEF] focus:ring-[#155EEF]"
                  />
                  <label htmlFor="featured" className="text-slate-900 font-bold cursor-pointer">
                    Mark as Featured Product (Highlights on Homepage & Best Deals)
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-[#155EEF] hover:bg-blue-700 text-white font-bold shadow-xs transition-colors"
                >
                  {saving ? "Saving..." : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
