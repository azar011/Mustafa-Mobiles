"use client";

import React, { useState, useEffect } from "react";
import { UserCheck, Plus, X, Loader2 } from "lucide-react";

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
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center pb-2 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">Staff & Technician Roster</h1>
          <p className="text-xs text-slate-400">
            Manage certified technicians, pickup agents, and delivery riders.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 bg-accent hover:bg-blue-600 text-white rounded-xl text-xs font-bold flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add Staff</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {staff.map((s) => (
          <div key={s.id} className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center font-bold text-accent">
              {s.name.charAt(0)}
            </div>
            <div>
              <h3 className="font-bold text-white text-sm">{s.name}</h3>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-500/10 text-accent">
                {s.role.replace(/_/g, " ")}
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono">+91 {s.phone}</p>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">Add Staff Member</h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateStaff} className="space-y-3">
              <div>
                <label className="block text-slate-400 font-bold mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-bold mb-1">Phone Number (10 Digits)</label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-bold mb-1">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white"
                >
                  <option value="TECHNICIAN">Technician</option>
                  <option value="PICKUP_AGENT">Pickup Agent</option>
                  <option value="DELIVERY_AGENT">Delivery Agent</option>
                  <option value="MANAGER">Store Manager</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 bg-accent text-white font-bold rounded-xl mt-2"
              >
                {saving ? "Saving..." : "Add to Roster"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
