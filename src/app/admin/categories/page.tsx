"use client";

import React, { useState, useEffect } from "react";
import { AdminTitle, Loading } from "@/components/admin/ui";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchCats = () => {
    setLoading(true);
    fetch("/api/categories")
      .then((res) => res.json())
      .then((d) => setCategories(d.categories || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCats();
  }, []);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      if (res.ok) {
        setName("");
        setDescription("");
        fetchCats();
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
      <AdminTitle title="Product categories" sub="Organize smartphones, chargers, headphones, and accessories." />

      <div className="grid gap-8 md:grid-cols-3">
        <section className="ruled space-y-3 self-start">
          <h2 className="text-lg font-bold text-navy-900">Add new category</h2>
          <form onSubmit={handleAddCategory} className="space-y-3">
            <div>
              <label htmlFor="cat-name" className="field-label">Category name *</label>
              <input id="cat-name" type="text" required placeholder="e.g. Smart Watches, Audio" value={name} onChange={(e) => setName(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="cat-desc" className="field-label">Description</label>
              <textarea id="cat-desc" rows={3} placeholder="Brief category summary..." value={description} onChange={(e) => setDescription(e.target.value)} className="field py-3" />
            </div>
            <button type="submit" disabled={saving} className="adm-btn adm-btn-primary w-full">{saving ? "Creating..." : "Save category"}</button>
          </form>
        </section>

        <section className="ruled md:col-span-2">
          <h2 className="text-lg font-bold text-navy-900">Active product categories</h2>
          {loading ? (
            <Loading />
          ) : categories.length === 0 ? (
            <p className="py-6 text-sm text-slate-600">No categories yet.</p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-200">
              {categories.map((c, i) => (
                <li key={c.id} className="rise flex items-center justify-between gap-3 py-3" style={{ "--i": i } as React.CSSProperties}>
                  <div className="min-w-0">
                    <p className="font-bold text-navy-900">{c.name}</p>
                    <p className="break-all font-mono text-xs text-slate-600">{c.slug}</p>
                  </div>
                  <span className="tabular shrink-0 text-sm font-semibold text-slate-700">{c._count?.products || 0} products</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
