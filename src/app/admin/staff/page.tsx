"use client";

import React, { useState, useEffect } from "react";
import { AdminTitle, Loading, EmptyState } from "@/components/admin/ui";
import { Plus, X } from "lucide-react";

export default function AdminStaffPage() {
  const [staff, setStaff] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("TECHNICIAN");
  const [saving, setSaving] = useState(false);

  const loadStaff = () => {
    setLoading(true);
    fetch("/api/staff")
      .then((res) => res.json())
      .then((d) => setStaff(d.staff || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, role }),
      });
      if (res.ok) {
        setName("");
        setPhone("");
        setModalOpen(false);
        loadStaff();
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
      <AdminTitle title="Staff" sub="Manage certified technicians, pickup agents, and delivery riders.">
        <button type="button" onClick={() => setModalOpen(true)} className="adm-btn adm-btn-primary">
          <Plus className="h-4 w-4" />
          Add staff
        </button>
      </AdminTitle>

      {loading ? (
        <Loading />
      ) : staff.length === 0 ? (
        <EmptyState title="No staff yet" />
      ) : (
        <table className="adm-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Phone</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.id}>
                <td className="text-base font-bold text-navy-900 md:text-sm">{s.name}</td>
                <td data-label="Role">{s.role.replace(/_/g, " ")}</td>
                <td data-label="Phone"><a href={`tel:${s.phone}`} className="tabular font-semibold text-primary hover:underline">+91 {s.phone}</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {modalOpen && (
        <div className="adm-overlay fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="staff-title" className="adm-dialog w-full max-w-md space-y-4 rounded-2xl bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 id="staff-title" className="text-lg font-bold text-navy-900">Add staff member</h2>
              <button type="button" aria-label="Close" onClick={() => setModalOpen(false)} className="flex h-11 w-11 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateStaff} className="space-y-3">
              <div>
                <label htmlFor="st-name" className="field-label">Full name</label>
                <input id="st-name" type="text" required value={name} onChange={(e) => setName(e.target.value)} className="field" />
              </div>
              <div>
                <label htmlFor="st-phone" className="field-label">Phone number (10 digits)</label>
                <input id="st-phone" type="tel" required maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value)} className="field" />
              </div>
              <div>
                <label htmlFor="st-role" className="field-label">Role</label>
                <select id="st-role" value={role} onChange={(e) => setRole(e.target.value)} className="field">
                  <option value="TECHNICIAN">Technician</option>
                  <option value="PICKUP_AGENT">Pickup Agent</option>
                  <option value="DELIVERY_AGENT">Delivery Agent</option>
                  <option value="MANAGER">Store Manager</option>
                </select>
              </div>
              <button type="submit" disabled={saving} className="adm-btn adm-btn-primary w-full">{saving ? "Saving..." : "Add to roster"}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
