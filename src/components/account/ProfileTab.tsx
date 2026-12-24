import React from "react";
import { Loader2, Phone, Edit2, Save } from "lucide-react";
import type { AccountCustomer } from "./types";

interface ProfileTabProps {
  customer: AccountCustomer;
  isEditingProfile: boolean;
  setIsEditingProfile: (editing: boolean) => void;
  handleSaveProfile: (e: React.FormEvent) => void;
  editName: string;
  setEditName: (value: string) => void;
  editEmail: string;
  setEditEmail: (value: string) => void;
  editPhone: string;
  setEditPhone: (value: string) => void;
  savingProfile: boolean;
}

export function ProfileTab({
  customer,
  isEditingProfile,
  setIsEditingProfile,
  handleSaveProfile,
  editName,
  setEditName,
  editEmail,
  setEditEmail,
  editPhone,
  setEditPhone,
  savingProfile,
}: ProfileTabProps) {
  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="section-title">Your profile</h2>
        {!isEditingProfile && (
          <button type="button" onClick={() => setIsEditingProfile(true)} className="btn-secondary">
            <Edit2 className="w-4 h-4" />
            Edit profile
          </button>
        )}
      </div>

      {isEditingProfile ? (
        <form onSubmit={handleSaveProfile} className="step-in space-y-4">
          <div>
            <label htmlFor="profile-name" className="field-label">Full name</label>
            <input
              id="profile-name"
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              required
              className="field"
            />
          </div>
          <div>
            <label htmlFor="profile-email" className="field-label">Email address</label>
            <input
              id="profile-email"
              type="email"
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              className="field"
            />
          </div>
          <div>
            <label htmlFor="profile-phone" className="field-label">Mobile number (10 digits)</label>
            <input
              id="profile-phone"
              type="tel"
              maxLength={10}
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
              readOnly
              className="field tabular !bg-slate-100 text-slate-600"
            />
            <p className="mt-1.5 text-sm text-slate-600">Your mobile number is your login. Contact the shop to change it.</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button type="submit" disabled={savingProfile} className="btn-primary">
              {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save changes
            </button>
            <button type="button" onClick={() => setIsEditingProfile(false)} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <dl className="ruled !pt-2 divide-y divide-slate-200">
            {[
              ["Customer name", customer.name],
              ["Mobile number", `+91 ${customer.phone}`],
              ["Registered email", customer.email || "Not linked yet"],
              ["Account status", "Active"],
            ].map(([term, value]) => (
              <div key={term} className="flex flex-wrap justify-between gap-x-6 py-3">
                <dt className="text-slate-600">{term}</dt>
                <dd className="font-semibold text-navy-900 break-all">{value}</dd>
              </div>
            ))}
          </dl>

          <div>
            <p className="text-navy-700">
              Need help with a service? Call Mustafa Mobiles, No. 5 Maraimalai Adigal St, Trichy.
            </p>
            <a href="tel:+916380166056" className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary-700 underline">
              <Phone className="w-4 h-4" />
              Call shop
            </a>
          </div>
        </>
      )}
    </div>
  );
}
