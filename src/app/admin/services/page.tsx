"use client";

import React, { useState, useEffect } from "react";
import { formatINR } from "@/lib/utils";
import { getServiceImage } from "@/lib/images";
import {
  Plus,
  Edit,
  Trash2,
  X,
  Loader2,
  Clock,
  CheckCircle2,
  Power,
} from "lucide-react";
import { AdminTitle, SearchField, Loading, EmptyState } from "@/components/admin/ui";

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
      } else {
        alert((await res.json().catch(() => null))?.error || "Could not update the service.");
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
        <div className="fixed top-5 right-5 z-50 bg-[#101828] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-sm font-bold border border-slate-700-4">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <AdminTitle title="Repair services" sub="Names, descriptions, photos, turnaround times and pricing shown to customers.">
        <button type="button" onClick={() => handleOpenModal()} className="adm-btn adm-btn-primary">
          <Plus className="w-4 h-4" />
          Add new service
        </button>
      </AdminTitle>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchField label="Search services" placeholder="Name, issue or slug" value={search} onChange={setSearch} />

        <div className="flex items-center gap-3 text-sm text-slate-600">
          <span className="font-medium">Total: <b>{services.length}</b></span>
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
        <Loading text="Loading service categories..." />
      ) : filteredServices.length === 0 ? (
        <EmptyState title="No Services Found">
          <p>{search ? `No services matched "${search}". Try clearing your search.` : "You haven't created any mobile repair service categories yet."}</p>
          <button type="button" onClick={() => handleOpenModal()} className="adm-btn adm-btn-primary mt-3">Add First Service Category</button>
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredServices.map((svc) => {
            const photoUrl = getServiceImage(svc.slug, svc.icon);
            return (
              <div
                key={svc.id}
                className={`bg-white rounded-2xl border overflow-hidden flex flex-col justify-between transition-all group ${
                  svc.isActive
                    ? "border-slate-200 hover:border-slate-300 hover:"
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

                    {/* Status Badge */}
                    <span
                      className={`absolute top-3 left-3 px-2 py-0.5 rounded-md text-xs font-bold ${
                        svc.isActive
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-700 text-slate-200"
                      }`}
                    >
                      {svc.isActive ? "Active" : "Hidden"}
                    </span>

                    {/* Turnaround Badge */}
                    <span className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-white/95 text-xs font-bold text-slate-800 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-500" />
                      {svc.estimatedTurnaround}
                    </span>

                    {/* Base Fee Badge */}
                    {svc.baseInspectionFee > 0 && (
                      <span className="absolute bottom-2.5 left-3 px-2 py-0.5 rounded-md bg-[#155EEF] text-xs font-bold text-white">
                        Base Inspection: {formatINR(svc.baseInspectionFee)}
                      </span>
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="min-w-0 break-words font-bold text-slate-900 text-sm group-hover:text-[#155EEF] transition-colors">
                        {svc.name}
                      </h3>
                      <span className="text-xs font-mono text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-200 max-w-full truncate">
                        {svc.slug}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {svc.description}
                    </p>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="p-4 pt-2.5 border-t border-slate-100 flex items-center justify-between text-sm bg-slate-50/50">
                  <button
                    onClick={() => handleToggleStatus(svc)}
                    className={`min-h-11 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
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
                      className="adm-btn adm-btn-secondary"
                      title="Edit Service Details & Image"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => handleDelete(svc.id, svc.name)}
                      className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-700 hover:bg-red-100"
                      aria-label="Delete or disable service"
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
        <div className="adm-overlay fixed inset-0 z-50 bg-navy-950/60 flex items-center justify-center p-4">
          <div className="adm-dialog bg-white border border-slate-200 rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-4 text-sm shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingService ? `Edit "${editingService.name}"` : "Add New Service Category"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update service title, diagnostic details, turnaround time, photograph, and pricing.
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {/* Service Name */}
              <div>
                <label htmlFor="admin-services-service-title--problem-n" className="field-label">Service Title / Problem Name *</label>
                <input id="admin-services-service-title--problem-n"
                  type="text"
                  required
                  placeholder="e.g. Display Replacement, Battery Health Service, Liquid Damage Repair"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="field"
                />
              </div>

              {/* Description */}
              <div>
                <label htmlFor="admin-services-description" className="field-label">Description *</label>
                <textarea id="admin-services-description"
                  rows={3}
                  required
                  placeholder="Comprehensive diagnostic details, OEM part quality, repair process, and warranty info..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="field py-3"
                />
              </div>

              {/* Turnaround Time & Helper Presets */}
              <div>
                <label htmlFor="admin-services-estimated-turnaround-tim" className="field-label">Estimated Turnaround Time</label>
                <input id="admin-services-estimated-turnaround-tim"
                  type="text"
                  placeholder="e.g. 2 - 4 Hours, 24 - 48 Hours"
                  value={estimatedTurnaround}
                  onChange={(e) => setEstimatedTurnaround(e.target.value)}
                  className="field mb-1.5"
                />
                <div className="flex flex-wrap gap-1.5">
                  {TURNAROUND_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setEstimatedTurnaround(preset)}
                      className={`px-2 py-0.5 rounded text-xs font-semibold transition-colors cursor-pointer border ${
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
                <label htmlFor="admin-services-base-inspection-fee" className="field-label">Base Inspection Fee (₹)</label>
                <input id="admin-services-base-inspection-fee"
                  type="number"
                  placeholder="0"
                  value={baseInspectionFee}
                  onChange={(e) => setBaseInspectionFee(e.target.value)}
                  className="field"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Optional initial inspection fee charged prior to detailed component quotation. Enter 0 for free initial diagnosis.
                </p>
              </div>

              {/* Service Photograph Image URL & Live Preview */}
              <div className="space-y-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <label htmlFor="admin-services-service-photograph-image" className="field-label">
                  Service Photograph Image URL
                </label>
                <input id="admin-services-service-photograph-image"
                  type="url"
                  placeholder="https://images.unsplash.com/... or direct image URL"
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    setImgError(false);
                  }}
                  className="field"
                />

                {/* Quick Presets */}
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-slate-500">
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
                    <div className="w-20 h-14 rounded-lg overflow-hidden border border-slate-200 bg-white shrink-0 relative">
                      {!imgError ? (
                        <img
                          src={imageUrl}
                          alt="Preview"
                          onError={() => setImgError(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-red-50 text-red-500 text-xs text-center p-1 font-bold">
                          Invalid Image
                        </div>
                      )}
                    </div>
                    <div className="space-y-0.5 text-xs">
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
                      <p className="text-xs text-slate-500 line-clamp-1">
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
                  className="adm-btn adm-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="adm-btn adm-btn-primary"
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
