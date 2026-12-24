"use client";

import React, { useState, useEffect } from "react";
import {
  MapPin,
  Truck,
  CreditCard,
  Phone,
  Save,
  CheckCircle2,
  Loader2,
  Building2,
  RotateCcw,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";
import { AdminTitle } from "@/components/admin/ui";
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
      } else {
        alert((await res.json().catch(() => null))?.error || "Could not save. Please try again.");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-[#155EEF] mx-auto" />
        <p className="text-sm mt-2">Loading system configurations...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <AdminTitle title="Settings" sub="Shop location, 20 KM service radius, pickup fees and UPI settlement.">
        {saved && (
          <p role="status" className="step-in flex items-center gap-2 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Settings saved successfully!
          </p>
        )}
      </AdminTitle>

      <form onSubmit={handleSave} className="space-y-6 text-sm">
        {/* 1. Shop Location & Coordinates */}
        <div className="ruled space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
            <MapPin className="w-4 h-4 text-red-500" />
            <span>Shop Reference Point & Google Maps</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="admin-settings-business-shop-name" className="field-label">Business Shop Name</label>
              <input id="admin-settings-business-shop-name"
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="field"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="admin-settings-full-shop-address" className="field-label">Full Shop Address</label>
              <textarea id="admin-settings-full-shop-address"
                rows={2}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="field py-3"
              />
            </div>

            <div>
              <label htmlFor="admin-settings-shop-latitude" className="field-label">Shop Latitude</label>
              <input id="admin-settings-shop-latitude"
                type="number"
                step="any"
                required
                value={latitude}
                onChange={(e) => setLatitude(Number(e.target.value))}
                className="field font-mono"
              />
            </div>

            <div>
              <label htmlFor="admin-settings-shop-longitude" className="field-label">Shop Longitude</label>
              <input id="admin-settings-shop-longitude"
                type="number"
                step="any"
                required
                value={longitude}
                onChange={(e) => setLongitude(Number(e.target.value))}
                className="field font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="admin-settings-google-maps-url" className="field-label">Google Maps URL</label>
              <input id="admin-settings-google-maps-url"
                type="url"
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                className="field"
              />
            </div>
          </div>
        </div>

        {/* 2. Service Coverage & Pickup Limits */}
        <div className="ruled space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
            <Truck className="w-4 h-4 text-[#155EEF]" />
            <span>Service Radius & Pickup/Delivery Charges</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="admin-settings-max-service-radius" className="field-label">
                Max Service Radius (KM) *
              </label>
              <input id="admin-settings-max-service-radius"
                type="number"
                required
                value={maxRadiusKm}
                onChange={(e) => setMaxRadiusKm(Number(e.target.value))}
                className="field"
              />
              <span className="text-xs text-slate-500 mt-1 block">
                Default: 20 KM. Strictly enforced on repair pickup and product delivery.
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="admin-settings-initial-pickup-fee" className="field-label">
                  Initial Pickup Fee (₹) *
                </label>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                  Active: ₹{pickupFee}
                </span>
              </div>
              <input id="admin-settings-initial-pickup-fee"
                type="number"
                min="0"
                step="1"
                required
                value={pickupFee}
                onChange={(e) => setPickupFee(Number(e.target.value))}
                placeholder="e.g. 1"
                className="field"
              />
              <span className="text-xs text-slate-500 mt-1 block">
                Charged initially during doorstep mobile service booking within {maxRadiusKm} KM.
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="admin-settings-product-delivery-charge" className="field-label">Product Delivery Charge (₹)</label>
                <span className="text-xs font-bold text-[#155EEF] bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
                  Active: ₹{baseDeliveryFee}
                </span>
              </div>
              <input id="admin-settings-product-delivery-charge"
                type="number"
                min="0"
                step="1"
                value={baseDeliveryFee}
                onChange={(e) => setBaseDeliveryFee(Number(e.target.value))}
                className="field"
              />
              <span className="text-xs text-slate-500 mt-1 block">
                Added to doorstep product order payments at checkout.
              </span>
            </div>

            <div>
              <label htmlFor="admin-settings-free-delivery-threshold" className="field-label">Free Delivery Threshold (₹)</label>
              <input id="admin-settings-free-delivery-threshold"
                type="number"
                min="0"
                step="1"
                value={freeDeliveryThreshold}
                onChange={(e) => setFreeDeliveryThreshold(Number(e.target.value))}
                className="field"
              />
              <span className="text-xs text-slate-500 mt-1 block">
                Orders above this amount get FREE delivery. Set to 0 to always charge ₹{baseDeliveryFee}.
              </span>
            </div>
          </div>
        </div>

        {/* 3. Contact & Store Operating Hours */}
        <div className="ruled space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
            <Phone className="w-4 h-4 text-emerald-600" />
            <span>Store Contact & Working Hours</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="admin-settings-phone-helpline" className="field-label">Phone Helpline</label>
              <input id="admin-settings-phone-helpline"
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="field"
              />
            </div>

            <div>
              <label htmlFor="admin-settings-whatsapp-number" className="field-label">WhatsApp Number</label>
              <input id="admin-settings-whatsapp-number"
                type="text"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                className="field"
              />
            </div>

            <div>
              <label htmlFor="admin-settings-support-email" className="field-label">Support Email</label>
              <input id="admin-settings-support-email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="field"
              />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="admin-settings-store-working-hours" className="field-label">Store Working Hours</label>
              <input id="admin-settings-store-working-hours"
                type="text"
                value={workingHours}
                onChange={(e) => setWorkingHours(e.target.value)}
                className="field"
              />
            </div>
          </div>
        </div>

        {/* 4. Settlement Bank Account & Business UPI */}
        <div className="ruled space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
            <Building2 className="w-4 h-4 text-emerald-600" />
            <span>Bank Settlement Account & Business UPI</span>
          </div>
          <p className="text-sm text-slate-500">
            All customer payments (pickup fees, quotation balance, and product orders) dynamically display this UPI ID and bank account.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="admin-settings-account-holder-name" className="field-label">Account Holder Name</label>
              <input id="admin-settings-account-holder-name"
                type="text"
                required
                value={bankAccountName}
                onChange={(e) => setBankAccountName(e.target.value)}
                placeholder="Mustafa Mobile"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="admin-settings-bank-name" className="field-label">Bank Name</label>
              <input id="admin-settings-bank-name"
                type="text"
                required
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="City Union Bank"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="admin-settings-bank-account-number" className="field-label">Bank Account Number</label>
              <input id="admin-settings-bank-account-number"
                type="text"
                required
                value={bankAccountNumber}
                onChange={(e) => setBankAccountNumber(e.target.value)}
                placeholder="500101013142921"
                className="field font-mono"
              />
            </div>

            <div>
              <label htmlFor="admin-settings-ifsc-code" className="field-label">IFSC Code</label>
              <input id="admin-settings-ifsc-code"
                type="text"
                required
                value={bankIfsc}
                onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                placeholder="CIUB0000026"
                className="field font-mono"
              />
            </div>

            <div>
              <label htmlFor="admin-settings-branch-name" className="field-label">Branch Name</label>
              <input id="admin-settings-branch-name"
                type="text"
                value={bankBranch}
                onChange={(e) => setBankBranch(e.target.value)}
                placeholder="Manapparai"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="admin-settings-business-upi-id--vpa" className="field-label">Business UPI ID / VPA</label>
              <input id="admin-settings-business-upi-id--vpa"
                type="text"
                required
                value={businessUpiId}
                onChange={(e) => setBusinessUpiId(e.target.value)}
                placeholder="azar1823@slc"
                className="field font-mono"
              />
            </div>
          </div>
        </div>

        {/* 5. Payment Gateway Settings */}
        <div className="ruled space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
            <CreditCard className="w-4 h-4 text-[#155EEF]" />
            <span>Payment Gateway Integration</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="admin-settings-gateway-provider" className="field-label">Gateway Provider</label>
              <select id="admin-settings-gateway-provider"
                value={paymentGateway}
                onChange={(e) => setPaymentGateway(e.target.value)}
                className="field"
              >
                <option value="RAZORPAY">Razorpay</option>
                <option value="CASHFREE">Cashfree Payments</option>
              </select>
            </div>

            <div>
              <label htmlFor="admin-settings-merchant-key-id" className="field-label">Merchant Key ID</label>
              <input id="admin-settings-merchant-key-id"
                type="text"
                value={razorpayKeyId}
                onChange={(e) => setRazorpayKeyId(e.target.value)}
                className="field font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="admin-settings-key-secret" className="field-label">Key Secret</label>
              <input id="admin-settings-key-secret"
                type="password"
                value={razorpayKeySecret}
                onChange={(e) => setRazorpayKeySecret(e.target.value)}
                placeholder="••••••••••••••••••••••••"
                className="field font-mono"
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
          className="adm-btn adm-btn-primary"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "Saving Changes..." : "Save Business Settings"}</span>
        </button>
      </form>

      {/* 6. Danger Zone: Operational Data Reset */}
      <div className="mt-8 space-y-4 rounded-2xl border border-red-300 bg-red-50 p-4 sm:p-6">
        <div className="flex items-center gap-2 pb-2 border-b border-red-200 text-red-900 font-bold text-sm">
          <AlertTriangle className="w-4 h-4 text-red-600" />
          <span>Danger zone: reset operational data</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <h3 className="font-bold text-slate-900 text-base">
              Clear All Orders & Service Bookings to Start from Beginning
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Permanently wipe all operational service requests, repair quotes, doorstep pickups, return deliveries,
              chat history, and payment records to reset your store workflow fresh.
            </p>
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-800 bg-emerald-100/70 px-3 py-1.5 rounded-xl border border-emerald-300 w-fit">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Customer accounts, login profiles & saved addresses are strictly preserved!</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsResetModalOpen(true)}
            className="adm-btn adm-btn-destroy max-w-full whitespace-normal py-2 text-center shrink-0 self-start sm:self-center"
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
