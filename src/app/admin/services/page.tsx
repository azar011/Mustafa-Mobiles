"use client";

import React, { useState, useEffect } from "react";
import { formatINR } from "@/lib/utils";
import { Wrench, Plus, Edit, Trash2, X, Loader2, Clock, Sparkles } from "lucide-react";

export default function AdminServicesPage() {
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<any>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [estimatedTurnaround, setEstimatedTurnaround] = useState("2 - 4 Hours");
  const [baseInspectionFee, setBaseInspectionFee] = useState("0");
  const [icon, setIcon] = useState("Wrench");
  const [saving, setSaving] = useState(false);

  const fetchServices = () => {
    setLoading(true);
    fetch("/api/services")
      .then((res) => res.json())
      .then((d) => setServices(d.services || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const handleOpenModal = (svc: any = null) => {
    if (svc) {
      setEditingService(svc);
      setName(svc.name);
      setDescription(svc.description);
      setEstimatedTurnaround(svc.estimatedTurnaround);
      setBaseInspectionFee(String(svc.baseInspectionFee));
      setIcon(svc.icon || "Wrench");
    } else {
      setEditingService(null);
      setName("");
      setDescription("");
      setEstimatedTurnaround("2 - 4 Hours");
      setBaseInspectionFee("0");
      setIcon("Wrench");
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        description,
        estimatedTurnaround,
        baseInspectionFee: Number(baseInspectionFee),
        icon,
      };

      const url = editingService ? `/api/services/${editingService.id}` : "/api/services";
      const method = editingService ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Failed to save service");
      setModalOpen(false);
      fetchServices();
    } catch (e: any) {
      alert(e.message || "Error saving service");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete or disable this service category?")) return;
    await fetch(`/api/services/${id}`, { method: "DELETE" });
    fetchServices();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Mobile Service Categories</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure mobile repair services, turnaround times, and initial inspection fees.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleOpenModal()}
          className="px-4 py-2.5 rounded-xl bg-[#155EEF] hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add Service Category</span>
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#155EEF]" />
          <p className="text-xs mt-2">Loading service categories...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((svc) => (
            <div
              key={svc.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 flex flex-col justify-between hover:border-slate-300 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 text-sm">{svc.name}</h3>
                  <span className="text-[10px] font-mono text-slate-400 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                    {svc.slug}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                  {svc.description}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium flex items-center gap-1 text-[11px]">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {svc.estimatedTurnaround}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleOpenModal(svc)}
                    className="p-1.5 rounded-lg bg-slate-50 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                    title="Edit Service"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(svc.id)}
                    className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                    title="Delete Service"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg p-6 space-y-4 text-xs shadow-xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900">
                {editingService ? "Edit Service" : "Add Service Category"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Service Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Screen Replacement, Battery Service"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Service description and diagnostic details..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Turnaround Time</label>
                  <input
                    type="text"
                    value={estimatedTurnaround}
                    onChange={(e) => setEstimatedTurnaround(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Base Inspection Fee (₹)</label>
                  <input
                    type="number"
                    value={baseInspectionFee}
                    onChange={(e) => setBaseInspectionFee(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                  />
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
                  {saving ? "Saving..." : "Save Service"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
