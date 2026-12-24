"use client";

import React, { useState, useEffect } from "react";
import { formatINR } from "@/lib/utils";
import {
  Plus,
  Edit,
  Trash2,
  X,
  CheckCircle2,
} from "lucide-react";
import { AdminTitle, SearchField, StatusChip, Loading, EmptyState } from "@/components/admin/ui";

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

      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || "Failed to save product");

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
      <AdminTitle title="Products" sub="Smartphones, fast chargers, earphones and mobile accessories.">
        <button type="button" onClick={() => handleOpenModal()} className="adm-btn adm-btn-primary">
          <Plus className="w-4 h-4" />
          Add new product
        </button>
      </AdminTitle>

      <SearchField label="Search products" placeholder="Name, SKU or brand" value={search} onChange={setSearch} />

      {/* Products Table */}
      <div>
        {loading ? (
          <Loading text="Loading products..." />
        ) : products.length === 0 ? (
          <EmptyState title="No products found">Add smartphones and accessories to your shop catalog.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Brand</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Featured</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td>
                      <div className="flex items-center gap-3 text-left">
                      <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 p-1 shrink-0 overflow-hidden flex items-center justify-center">
                        <img
                          src={p.images?.[0]?.url || "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=300&auto=format&fit=crop&q=80"}
                          alt=""
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 ">{p.name}</p>
                        <p className="text-xs text-slate-500 font-mono mt-0.5">{p.sku}</p>
                      </div>
                      </div>
                    </td>
                    <td data-label="Category" className="text-slate-700 font-medium">{p.category?.name}</td>
                    <td data-label="Brand" className="font-semibold text-slate-900">{p.brand}</td>
                    <td data-label="Price">
                      <p className="font-bold text-slate-900 text-sm">{formatINR(p.sellingPrice)}</p>
                      {p.originalPrice > p.sellingPrice && (
                        <p className="text-xs text-slate-500 line-through">
                          {formatINR(p.originalPrice)}
                        </p>
                      )}
                    </td>
                    <td data-label="Stock">
                      <StatusChip tone={p.stock < 5 ? "red" : p.stock < 15 ? "amber" : "green"}>{p.stock} units</StatusChip>
                    </td>
                    <td data-label="Featured">
                      {p.isFeatured ? (
                        <StatusChip tone="blue">Featured</StatusChip>
                      ) : (
                        <span className="text-slate-500">-</span>
                      )}
                    </td>
                    <td className="md:text-right space-x-1.5">
                      <button
                        onClick={() => handleOpenModal(p)}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 border border-slate-300"
                        title="Edit Product"
                        aria-label="Edit Product"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(p.id)}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-red-700 hover:bg-red-50 border border-red-300"
                        title="Deactivate Product"
                        aria-label="Deactivate Product"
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
        <div className="adm-overlay fixed inset-0 z-50 bg-navy-950/60 flex items-center justify-center p-4">
          <div className="adm-dialog bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4 text-sm shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {editingProduct ? "Edit Product" : "Add New Product"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label htmlFor="admin-products-product-title" className="field-label">Product Title *</label>
                  <input id="admin-products-product-title"
                    type="text"
                    required
                    placeholder="e.g. iPhone 15 Pro, 65W Fast Charger..."
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="field"
                  />
                </div>

                <div>
                  <label htmlFor="admin-products-sku" className="field-label">SKU *</label>
                  <input id="admin-products-sku"
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="field font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="admin-products-brand" className="field-label">Brand *</label>
                  <input id="admin-products-brand"
                    type="text"
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="field"
                  />
                </div>

                <div>
                  <label htmlFor="admin-products-category" className="field-label">Category *</label>
                  <select id="admin-products-category"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="field"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="admin-products-stock-units" className="field-label">Stock Units *</label>
                  <input id="admin-products-stock-units"
                    type="number"
                    required
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="field"
                  />
                </div>

                <div>
                  <label htmlFor="admin-products-selling-price" className="field-label">Selling Price (₹ INR) *</label>
                  <input id="admin-products-selling-price"
                    type="number"
                    required
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                    className="field"
                  />
                </div>

                <div>
                  <label htmlFor="admin-products-original-price--mrp" className="field-label">Original Price / MRP (₹)</label>
                  <input id="admin-products-original-price--mrp"
                    type="number"
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    className="field"
                  />
                </div>

                <div className="col-span-2 space-y-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <label htmlFor="admin-products-product-photograph-image" className="field-label">Product Photograph Image URL</label>
                  <input id="admin-products-product-photograph-image"
                    type="url"
                    value={imageUrl}
                    onChange={(e) => {
                      setImageUrl(e.target.value);
                      setImgError(false);
                    }}
                    placeholder="https://... (Cloudinary, Unsplash, or direct image URL)"
                    className="field"
                  />

                  {/* Preset Pills */}
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-slate-500">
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
                          className={`px-2 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer border ${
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
                          <div className="w-full h-full flex items-center justify-center bg-red-50 text-red-500 text-xs font-bold text-center">
                            Invalid URL
                          </div>
                        )}
                      </div>
                      <div className="space-y-0.5 text-xs">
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
                        <p className="text-xs text-slate-500 line-clamp-1">{imageUrl}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="col-span-2">
                  <label htmlFor="admin-products-description" className="field-label">Description *</label>
                  <textarea id="admin-products-description"
                    rows={3}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="field py-3"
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
                  className="adm-btn adm-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="adm-btn adm-btn-primary"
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
