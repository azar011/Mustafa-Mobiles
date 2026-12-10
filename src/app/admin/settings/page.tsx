"use client";

import React, { useState, useEffect } from "react";
import {
  Settings,
  MapPin,
  Truck,
  CreditCard,
  Phone,
  Save,
  CheckCircle2,
  ExternalLink,
  ShieldAlert,
  Loader2,
  Building2,
  QrCode,
  Navigation,
  RotateCcw,
  Trash2,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";
import ResetOperationalDataModal from "@/components/admin/ResetOperationalDataModal";

export default function AdminSettingsPage() {
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Form states
  const [shopName, setShopName] = useState("");
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState(10.7868911);
  const [longitude, setLongitude] = useState(78.7003777);
  const [googleMapsUrl, setGoogleMapsUrl] = useState("");
  const [maxRadiusKm, setMaxRadiusKm] = useState(20);
  const [pickupFee, setPickupFee] = useState(1);
  const [baseDeliveryFee, setBaseDeliveryFee] = useState(40);
  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState(999);
  const [contactPhone, setContactPhone] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [workingHours, setWorkingHours] = useState("");
  const [paymentGateway, setPaymentGateway] = useState("RAZORPAY");
  const [isPaymentTestMode, setIsPaymentTestMode] = useState(true);
  const [razorpayKeyId, setRazorpayKeyId] = useState("");
  const [razorpayKeySecret, setRazorpayKeySecret] = useState("");
  const [bankAccountName, setBankAccountName] = useState("Mustafa Mobile");
  const [bankAccountNumber, setBankAccountNumber] = useState("500101013142921");
  const [bankName, setBankName] = useState("City Union Bank");
  const [bankIfsc, setBankIfsc] = useState("CIUB0000026");
  const [bankBranch, setBankBranch] = useState("Manapparai");
  const [businessUpiId, setBusinessUpiId] = useState("azar1823@slc");

  useEffect(() => {
    fetch("/api/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data.settings) {
          const s = data.settings;
          setSettings(s);
          setShopName(s.shopName);
          setAddress(s.address);
          setLatitude(s.latitude);
          setLongitude(s.longitude);
          setGoogleMapsUrl(s.googleMapsUrl);
          setMaxRadiusKm(s.maxServiceRadiusKm);
          setPickupFee(s.pickupFee);
          setBaseDeliveryFee(s.baseDeliveryFee);
          setFreeDeliveryThreshold(s.freeDeliveryThreshold);
          setContactPhone(s.contactPhone);
          setWhatsappNumber(s.whatsappNumber);
          setContactEmail(s.contactEmail);
          setWorkingHours(s.workingHours);
          setPaymentGateway(s.paymentGateway);
          setIsPaymentTestMode(s.isPaymentTestMode);
          setRazorpayKeyId(s.razorpayKeyId || "");
          setRazorpayKeySecret(s.razorpayKeySecret || "");
          setBankAccountName(s.bankAccountName || "Mustafa Mobile");
          setBankAccountNumber(s.bankAccountNumber || "500101013142921");
          setBankName(s.bankName || "City Union Bank");
          setBankIfsc(s.bankIfsc || "CIUB0000026");
          setBankBranch(s.bankBranch || "Manapparai");
          setBusinessUpiId(s.businessUpiId || "azar1823@slc");
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopName,
          address,
          latitude: Number(latitude),
          longitude: Number(longitude),
          googleMapsUrl,
          maxServiceRadiusKm: Number(maxRadiusKm),
          pickupFee: Number(pickupFee),
          baseDeliveryFee: Number(baseDeliveryFee),
          freeDeliveryThreshold: Number(freeDeliveryThreshold),
          contactPhone,
          whatsappNumber,
          contactEmail,
          workingHours,
          paymentGateway,
          isPaymentTestMode,
          razorpayKeyId,
          razorpayKeySecret,
          bankAccountName,
          bankAccountNumber,
          bankName,
          bankIfsc,
          bankBranch,
          businessUpiId,
        }),
      });

      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-slate-400">
        <Loader2 className="w-8 h-8 animate-spin text-[#155EEF] mx-auto" />
        <p className="text-xs mt-2">Loading system configurations...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Website & Shop Settings</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure shop coordinates, 20 KM service radius enforcement, pickup fees, and UPI bank settlement.
          </p>
        </div>

        {saved && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Settings saved successfully!</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6 text-xs">
        {/* 1. Shop Location & Coordinates */}
        <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 text-slate-900 font-black text-sm">
            <MapPin className="w-4 h-4 text-red-500" />
            <span>Shop Reference Point & Google Maps</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-slate-700 font-bold mb-1">Business Shop Name</label>
              <input
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-bold focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-700 font-bold mb-1">Full Shop Address</label>
              <textarea
                rows={2}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Shop Latitude</label>
              <input
                type="number"
                step="any"
                required
                value={latitude}
                onChange={(e) => setLatitude(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-mono focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Shop Longitude</label>
              <input
                type="number"
                step="any"
                required
                value={longitude}
                onChange={(e) => setLongitude(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-mono focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-700 font-bold mb-1">Google Maps URL</label>
              <input
                type="url"
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* 2. Service Coverage & Pickup Limits */}
        <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 text-slate-900 font-black text-sm">
            <Truck className="w-4 h-4 text-[#155EEF]" />
            <span>Service Radius & Pickup/Delivery Charges</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">
                Max Service Radius (KM) *
              </label>
              <input
                type="number"
                required
                value={maxRadiusKm}
                onChange={(e) => setMaxRadiusKm(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-bold focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">
                Default: 20 KM. Strictly enforced on repair pickup and product delivery.
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-slate-700 font-bold">
                  Initial Pickup Fee (₹) *
                </label>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                  Active: ₹{pickupFee}
                </span>
              </div>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={pickupFee}
                onChange={(e) => setPickupFee(Number(e.target.value))}
                placeholder="e.g. 1"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-black text-sm text-emerald-700 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">
                Charged initially during doorstep mobile service booking within {maxRadiusKm} KM.
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-slate-700 font-bold">Product Delivery Charge (₹)</label>
                <span className="text-[11px] font-bold text-[#155EEF] bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
                  Active: ₹{baseDeliveryFee}
                </span>
              </div>
              <input
                type="number"
                min="0"
                step="1"
                value={baseDeliveryFee}
                onChange={(e) => setBaseDeliveryFee(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-bold focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">
                Added to doorstep product order payments at checkout.
              </span>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Free Delivery Threshold (₹)</label>
              <input
                type="number"
                min="0"
                step="1"
                value={freeDeliveryThreshold}
                onChange={(e) => setFreeDeliveryThreshold(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">
                Orders above this amount get FREE delivery. Set to 0 to always charge ₹{baseDeliveryFee}.
              </span>
            </div>
          </div>
        </div>

        {/* 3. Contact & Store Operating Hours */}
        <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 text-slate-900 font-black text-sm">
            <Phone className="w-4 h-4 text-emerald-600" />
            <span>Store Contact & Working Hours</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Phone Helpline</label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">WhatsApp Number</label>
              <input
                type="text"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Support Email</label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-slate-700 font-bold mb-1">Store Working Hours</label>
              <input
                type="text"
                value={workingHours}
                onChange={(e) => setWorkingHours(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* 4. Settlement Bank Account & Business UPI */}
        <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 text-slate-900 font-black text-sm">
            <Building2 className="w-4 h-4 text-emerald-600" />
            <span>Bank Settlement Account & Business UPI</span>
          </div>
          <p className="text-xs text-slate-500">
            All customer payments (pickup fees, quotation balance, and product orders) dynamically display this UPI ID and bank account.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Account Holder Name</label>
              <input
                type="text"
                required
                value={bankAccountName}
                onChange={(e) => setBankAccountName(e.target.value)}
                placeholder="Mustafa Mobile"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-bold focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Bank Name</label>
              <input
                type="text"
                required
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="City Union Bank"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-bold focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Bank Account Number</label>
              <input
                type="text"
                required
                value={bankAccountNumber}
                onChange={(e) => setBankAccountNumber(e.target.value)}
                placeholder="500101013142921"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-mono focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">IFSC Code</label>
              <input
                type="text"
                required
                value={bankIfsc}
                onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                placeholder="CIUB0000026"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-mono uppercase focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Branch Name</label>
              <input
                type="text"
                value={bankBranch}
                onChange={(e) => setBankBranch(e.target.value)}
                placeholder="Manapparai"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Business UPI ID / VPA</label>
              <input
                type="text"
                required
                value={businessUpiId}
                onChange={(e) => setBusinessUpiId(e.target.value)}
                placeholder="azar1823@slc"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-[#155EEF] font-mono font-bold focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* 5. Payment Gateway Settings */}
        <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 text-slate-900 font-black text-sm">
            <CreditCard className="w-4 h-4 text-[#155EEF]" />
            <span>Payment Gateway Integration</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Gateway Provider</label>
              <select
                value={paymentGateway}
                onChange={(e) => setPaymentGateway(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-semibold focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              >
                <option value="RAZORPAY">Razorpay</option>
                <option value="CASHFREE">Cashfree Payments</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Merchant Key ID</label>
              <input
                type="text"
                value={razorpayKeyId}
                onChange={(e) => setRazorpayKeyId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-mono focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-700 font-bold mb-1">Key Secret</label>
              <input
                type="password"
                value={razorpayKeySecret}
                onChange={(e) => setRazorpayKeySecret(e.target.value)}
                placeholder="••••••••••••••••••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-mono focus:ring-2 focus:ring-[#155EEF] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <input
                type="checkbox"
                id="testmode"
                checked={isPaymentTestMode}
                onChange={(e) => setIsPaymentTestMode(e.target.checked)}
                className="w-4 h-4 rounded text-[#155EEF] focus:ring-[#155EEF]"
              />
              <label htmlFor="testmode" className="text-slate-900 font-bold cursor-pointer">
                Enable Sandbox / Test Simulation Mode (Instant mock verification for testing)
              </label>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-8 py-3.5 bg-[#155EEF] hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "Saving Changes..." : "Save Business Settings"}</span>
        </button>
      </form>

      {/* 6. Danger Zone: Operational Data Reset */}
      <div className="bg-red-50/60 p-6 sm:p-7 rounded-3xl border-2 border-red-200/80 shadow-xs space-y-4 mt-8">
        <div className="flex items-center gap-2 pb-2 border-b border-red-200 text-red-900 font-black text-sm">
          <AlertTriangle className="w-4 h-4 text-red-600" />
          <span>Danger Zone • Reset Operational Lifecycle Data</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <h3 className="font-black text-slate-900 text-base">
              Clear All Orders & Service Bookings to Start from Beginning
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Permanently wipe all operational service requests, repair quotes, doorstep pickups, return deliveries,
              chat history, and payment records to reset your store workflow fresh.
            </p>
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 bg-emerald-100/70 px-3 py-1.5 rounded-xl border border-emerald-300 w-fit">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Customer accounts, login profiles & saved addresses are strictly preserved!</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsResetModalOpen(true)}
            className="px-6 py-3.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl shadow-md shadow-red-200 transition-all flex items-center gap-2 shrink-0 self-start sm:self-center cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Clear Operational Data & Start Fresh</span>
          </button>
        </div>
      </div>

      {/* Reset Modal */}
      <ResetOperationalDataModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
      />
    </div>
  );
}
