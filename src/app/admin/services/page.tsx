"use client";

import React, { useState, useEffect } from "react";
import { formatINR } from "@/lib/utils";
import { getServiceImage } from "@/lib/images";
import {
  Wrench,
  Plus,
  Edit,
  Trash2,
  X,
  Loader2,
  Clock,
  Sparkles,
  Search,
  CheckCircle2,
  Layers,
  Power,
  AlertTriangle,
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

const TURNAROUND_PRESETS = [
  "1 - 2 Hours",
  "2 - 4 Hours",
  "Same Day",
  "24 - 48 Hours",
  "2 - 3 Days",
];

export default function AdminServicesPage() {
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<any>(null);

  // Form State
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [estimatedTurnaround, setEstimatedTurnaround] = useState("2 - 4 Hours");
  const [baseInspectionFee, setBaseInspectionFee] = useState("0");
  const [imageUrl, setImageUrl] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const fetchServices = () => {
    setLoading(true);
    fetch("/api/services?all=true")
      .then((res) => res.json())
      .then((d) => setServices(d.services || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleOpenModal = (svc: any = null) => {
    setImgError(false);
    if (svc) {
      setEditingService(svc);
      setName(svc.name);
      setDescription(svc.description);
      setEstimatedTurnaround(svc.estimatedTurnaround || "2 - 4 Hours");
      setBaseInspectionFee(String(svc.baseInspectionFee ?? 0));
      setIsActive(svc.isActive ?? true);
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
      setIsActive(true);
      setImageUrl(SERVICE_PRESETS[0].url);
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !description.trim()) {
      alert("Please provide both a service name and description.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        estimatedTurnaround: estimatedTurnaround.trim() || "2 - 4 Hours",
        baseInspectionFee: Number(baseInspectionFee) || 0,
        imageUrl: imageUrl.trim(),
        icon: imageUrl.trim() || "Wrench",
        isActive,
      };

      const url = editingService ? `/api/services/${editingService.id}` : "/api/services";
      const method = editingService ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || "Failed to save service");
      }

      setModalOpen(false);
      showToast(editingService ? "Service updated successfully!" : "New service added successfully!");
      fetchServices();
    } catch (e: any) {
      alert(e.message || "Error saving service");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (svc: any) => {
    const nextStatus = !svc.isActive;
    try {
      const res = await fetch(`/api/services/${svc.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextStatus }),
      });
      if (res.ok) {
        showToast(nextStatus ? `"${svc.name}" is now Active` : `"${svc.name}" is now Hidden`);
        fetchServices();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: string, svcName: string) => {
    if (!confirm(`Are you sure you want to delete or disable "${svcName}"?`)) return;
    try {
      const res = await fetch(`/api/services/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      showToast(data.message || "Service removed");
      fetchServices();
    } catch (e: any) {
      alert(e.message || "Failed to delete service");
    }
  };

  const filteredServices = services.filter((s) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.name?.toLowerCase().includes(q) ||
      s.description?.toLowerCase().includes(q) ||
      s.slug?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-5 right-5 z-50 bg-[#101828] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold border border-slate-700 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Mobile Service Categories</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#eff4ff] text-[#155EEF] border border-[#d1e0ff]">
              {services.length} Total
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Create new mobile repair services, edit existing names and descriptions, update photographs, turnaround times, and pricing.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleOpenModal()}
          className="px-4 py-2.5 rounded-xl bg-[#155EEF] hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Service</span>
        </button>
      </div>

      {/* Search Bar & Quick Stats */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            placeholder="Search services by name, issue, or slug..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-4 py-2.5 pl-10 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#155EEF] shadow-xs"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
            Active: <b>{services.filter((s) => s.isActive).length}</b>
          </span>
          <span className="text-slate-300">•</span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-2 h-2 rounded-full bg-slate-300 inline-block" />
            Hidden: <b>{services.filter((s) => !s.isActive).length}</b>
          </span>
        </div>
      </div>

      {/* Services Grid */}
      {loading ? (
        <div className="py-20 text-center text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#155EEF]" />
          <p className="text-xs mt-2">Loading service categories...</p>
        </div>
      ) : filteredServices.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#eff4ff] text-[#155EEF] flex items-center justify-center mx-auto">
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">No Services Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {search ? `No services matched "${search}". Try clearing your search.` : "You haven't created any mobile repair service categories yet."}
          </p>
          <button
            type="button"
            onClick={() => handleOpenModal()}
            className="px-4 py-2 rounded-xl bg-[#155EEF] text-white text-xs font-bold shadow-xs hover:bg-blue-700 cursor-pointer"
          >
            Add First Service Category
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredServices.map((svc) => {
            const photoUrl = getServiceImage(svc.slug, svc.icon);
            return (
              <div
                key={svc.id}
                className={`bg-white rounded-2xl border shadow-xs overflow-hidden flex flex-col justify-between transition-all group ${
                  svc.isActive
                    ? "border-slate-200 hover:border-slate-300 hover:shadow-md"
                    : "border-slate-200 opacity-60 bg-slate-50/50"
                }`}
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

                    {/* Status Badge */}
                    <span
                      className={`absolute top-3 left-3 px-2 py-0.5 rounded-md text-[10px] font-bold shadow-xs ${
                        svc.isActive
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-700 text-slate-200"
                      }`}
                    >
                      {svc.isActive ? "Active" : "Hidden"}
                    </span>

                    {/* Turnaround Badge */}
                    <span className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-white/95 backdrop-blur-xs text-[10px] font-bold text-slate-800 shadow-xs flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-500" />
                      {svc.estimatedTurnaround}
                    </span>

                    {/* Base Fee Badge */}
                    {svc.baseInspectionFee > 0 && (
                      <span className="absolute bottom-2.5 left-3 px-2 py-0.5 rounded-md bg-[#155EEF] text-[10px] font-bold text-white shadow-xs">
                        Base Inspection: {formatINR(svc.baseInspectionFee)}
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
                <div className="p-4 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs bg-slate-50/50">
                  <button
                    onClick={() => handleToggleStatus(svc)}
                    className={`text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      svc.isActive
                        ? "text-emerald-700 hover:text-emerald-900"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                    title={svc.isActive ? "Click to hide from customers" : "Click to activate"}
                  >
                    <Power className="w-3 h-3" />
                    <span>{svc.isActive ? "Active (Hide)" : "Hidden (Activate)"}</span>
                  </button>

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
                      onClick={() => handleDelete(svc.id, svc.name)}
                      className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
                      title="Delete / Disable Service"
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
                  {editingService ? `Edit "${editingService.name}"` : "Add New Service Category"}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Update service title, diagnostic details, turnaround time, photograph, and pricing.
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
                <label className="block text-slate-700 font-bold mb-1">Service Title / Problem Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Display Replacement, Battery Health Service, Liquid Damage Repair"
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
                  placeholder="Comprehensive diagnostic details, OEM part quality, repair process, and warranty info..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                />
              </div>

              {/* Turnaround Time & Helper Presets */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">Estimated Turnaround Time</label>
                <input
                  type="text"
                  placeholder="e.g. 2 - 4 Hours, 24 - 48 Hours"
                  value={estimatedTurnaround}
                  onChange={(e) => setEstimatedTurnaround(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none mb-1.5"
                />
                <div className="flex flex-wrap gap-1.5">
                  {TURNAROUND_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setEstimatedTurnaround(preset)}
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors cursor-pointer border ${
                        estimatedTurnaround === preset
                          ? "bg-[#155EEF] text-white border-[#155EEF]"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Base Inspection Fee */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">Base Inspection Fee (₹)</label>
                <input
                  type="number"
                  placeholder="0"
                  value={baseInspectionFee}
                  onChange={(e) => setBaseInspectionFee(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Optional initial inspection fee charged prior to detailed component quotation. Enter 0 for free initial diagnosis.
                </p>
              </div>

              {/* Service Photograph Image URL & Live Preview */}
              <div className="space-y-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <label className="block text-slate-800 font-bold">
                  Service Photograph Image URL
                </label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/... or direct image URL"
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    setImgError(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
                />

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

              {/* Active Toggle */}
              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <input
                  type="checkbox"
                  id="active-toggle"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded text-[#155EEF] focus:ring-[#155EEF]"
                />
                <label htmlFor="active-toggle" className="text-slate-900 font-bold cursor-pointer">
                  Service Active & Visible to Customers
                </label>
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
