"use client";

import React, { useState, useEffect } from "react";
import { formatINR } from "@/lib/utils";
import { getServiceImage, SERVICE_IMAGES } from "@/lib/images";
import {
  Wrench,
  Plus,
  Edit,
  Trash2,
  X,
  Loader2,
  Clock,
  Sparkles,
  Image as ImageIcon,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

const SERVICE_PRESETS = [
  { label: "Display / Screen", url: "https://images.unsplash.com/photo-1563770660941-20978e870e26?auto=format&fit=crop&w=800&q=80" },
  { label: "Battery", url: "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?auto=format&fit=crop&w=800&q=80" },
  { label: "Charging Port", url: "https://images.unsplash.com/photo-1588508065123-287b28e013da?auto=format&fit=crop&w=800&q=80" },
  { label: "Speaker", url: "https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=800&q=80" },
  { label: "Camera", url: "https://images.unsplash.com/photo-1520333789090-1afc82db536a?auto=format&fit=crop&w=800&q=80" },
  { label: "Water Damage", url: "https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?auto=format&fit=crop&w=800&q=80" },
  { label: "Back Panel / Glass", url: "https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=800&q=80" },
  { label: "General Diagnostics", url: "https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=800&q=80" },
];

export default function AdminServicesPage() {
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<any>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [estimatedTurnaround, setEstimatedTurnaround] = useState("2 - 4 Hours");
  const [baseInspectionFee, setBaseInspectionFee] = useState("0");
  const [imageUrl, setImageUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [imgError, setImgError] = useState(false);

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
    setImgError(false);
    if (svc) {
      setEditingService(svc);
      setName(svc.name);
      setDescription(svc.description);
      setEstimatedTurnaround(svc.estimatedTurnaround || "2 - 4 Hours");
      setBaseInspectionFee(String(svc.baseInspectionFee ?? 0));
      const currentImg =
        svc.icon && (svc.icon.startsWith("http") || svc.icon.startsWith("/"))
          ? svc.icon
          : getServiceImage(svc.slug);
      setImageUrl(currentImg);
    } else {
      setEditingService(null);
      setName("");
      setDescription("");
      setEstimatedTurnaround("2 - 4 Hours");
      setBaseInspectionFee("0");
      setImageUrl(SERVICE_PRESETS[0].url);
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
        imageUrl: imageUrl.trim(),
        icon: imageUrl.trim() || "Wrench",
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
            Configure mobile repair services, names, descriptions, photographs, turnaround times, and inspection fees.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleOpenModal()}
          className="px-4 py-2.5 rounded-xl bg-[#155EEF] hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {services.map((svc) => {
            const photoUrl = getServiceImage(svc.slug, svc.icon);
            return (
              <div
                key={svc.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col justify-between hover:border-slate-300 hover:shadow-md transition-all group"
              >
                <div>
                  {/* Photo Header */}
                  <div className="relative aspect-[16/9] w-full bg-slate-100 overflow-hidden">
                    <img
                      src={photoUrl}
                      alt={svc.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10" />

                    <span className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-white/95 backdrop-blur-xs text-[10px] font-bold text-slate-800 shadow-xs flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-500" />
                      {svc.estimatedTurnaround}
                    </span>

                    {svc.baseInspectionFee > 0 && (
                      <span className="absolute bottom-2.5 left-3 px-2 py-0.5 rounded-md bg-[#155EEF] text-[10px] font-bold text-white shadow-xs">
                        Base Fee: {formatINR(svc.baseInspectionFee)}
                      </span>
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-slate-900 text-sm group-hover:text-[#155EEF] transition-colors line-clamp-1">
                        {svc.name}
                      </h3>
                      <span className="text-[10px] font-mono text-slate-400 bg-slate-50 px-2 py-0.5 rounded border border-slate-200 shrink-0">
                        {svc.slug}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {svc.description}
                    </p>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="p-4 pt-2 border-t border-slate-100 flex items-center justify-between text-xs bg-slate-50/50">
                  <span className="text-[11px] text-slate-500 font-medium">
                    Status: <span className="text-emerald-600 font-bold">Active</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleOpenModal(svc)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:text-[#155EEF] hover:border-[#155EEF]/40 font-semibold text-xs flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                      title="Edit Service Details & Image"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => handleDelete(svc.id)}
                      className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
                      title="Delete / Deactivate Service"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Service Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-4 text-xs shadow-xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  {editingService ? "Edit Service Category" : "Add Service Category"}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Update service title, details, diagnosis pricing, and display photography.
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {/* Service Name */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">Service Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Display Replacement, Battery Health Fix"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Comprehensive description of repair steps, OEM component quality, and warranty..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                />
              </div>

              {/* Turnaround Time & Base Fee */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Estimated Turnaround</label>
                  <input
                    type="text"
                    placeholder="e.g. 2 - 4 Hours, 24 Hours"
                    value={estimatedTurnaround}
                    onChange={(e) => setEstimatedTurnaround(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Base Inspection Fee (₹)</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={baseInspectionFee}
                    onChange={(e) => setBaseInspectionFee(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                  />
                </div>
              </div>

              {/* Service Photograph Image URL & Live Preview */}
              <div className="space-y-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <label className="block text-slate-800 font-bold">
                  Service Photograph Image URL
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/... or direct image URL"
                    value={imageUrl}
                    onChange={(e) => {
                      setImageUrl(e.target.value);
                      setImgError(false);
                    }}
                    className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                  />
                </div>

                {/* Quick Presets */}
                <div className="space-y-1">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                    Quick Preset Images:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SERVICE_PRESETS.map((preset) => (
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
                    <div className="w-20 h-14 rounded-lg overflow-hidden border border-slate-200 bg-white shrink-0 relative">
                      {!imgError ? (
                        <img
                          src={imageUrl}
                          alt="Preview"
                          onError={() => setImgError(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-red-50 text-red-500 text-[9px] text-center p-1 font-bold">
                          Invalid Image
                        </div>
                      )}
                    </div>
                    <div className="space-y-0.5 text-[11px]">
                      <p className="font-bold text-slate-800 flex items-center gap-1">
                        {!imgError ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Live Image Preview Ready
                          </>
                        ) : (
                          <span className="text-red-600">Failed to load preview</span>
                        )}
                      </p>
                      <p className="text-[10px] text-slate-500 line-clamp-1">
                        {imageUrl}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Form Buttons */}
              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-[#155EEF] hover:bg-blue-700 text-white font-bold shadow-xs transition-colors cursor-pointer flex items-center gap-2"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{saving ? "Saving..." : editingService ? "Update Service" : "Create Service"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
