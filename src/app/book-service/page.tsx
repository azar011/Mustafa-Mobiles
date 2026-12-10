"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { formatINR } from "@/lib/utils";
import { getServiceImage } from "@/lib/images";
import { PaymentModal } from "@/components/PaymentModal";
import {
  Wrench,
  Smartphone,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Navigation,
  CreditCard,
  Truck,
  Printer,
  Loader2,
  Upload,
  X,
  Phone,
  HelpCircle,
  Clock,
  ShieldCheck,
  ChevronRight,
  User,
} from "lucide-react";

const DEVICE_TYPES = ["Smartphone", "Tablet", "Foldable Phone", "Feature / Keypad Phone"];

const PROBLEM_CATEGORIES = [
  { id: "display-replacement", name: "Broken Display / Touch Issue", slug: "display-replacement" },
  { id: "battery-replacement", name: "Battery Problem / Rapid Drain", slug: "battery-replacement" },
  { id: "charging-problem", name: "Charging Problem / Loose Port", slug: "charging-problem" },
  { id: "speaker-repair", name: "Speaker Problem / Low Volume", slug: "speaker-repair" },
  { id: "camera-repair", name: "Camera Problem / Blurry Lens", slug: "camera-repair" },
  { id: "software-installation", name: "Software Problem / Bootloop", slug: "software-installation" },
  { id: "water-damage", name: "Water Damage / Liquid Spill", slug: "water-damage" },
  { id: "other-issues", name: "Other Problem / Diagnostics", slug: "other-issues" },
];

const BOOK_SERVICE_DRAFT_KEY = "mm_book_service_draft";

export default function BookServicePage() {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);

  // Step 1: Device Information
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [deviceType, setDeviceType] = useState("Smartphone");

  // Step 2: Problem Selection
  const [selectedProblem, setSelectedProblem] = useState(PROBLEM_CATEGORIES[0].name);
  const [selectedServiceId, setSelectedServiceId] = useState<string>("");
  const [dbServices, setDbServices] = useState<any[]>([]);
  const [problemDescription, setProblemDescription] = useState("");
  const [deviceImageUrls, setDeviceImageUrls] = useState<string[]>([]);
  const [imageInput, setImageInput] = useState("");

  // Step 3: Address & Customer Details
  const [customer, setCustomer] = useState<any>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");

  // Customer Phone & Address
  const [doorNo, setDoorNo] = useState("");
  const [street, setStreet] = useState("");
  const [area, setArea] = useState("");
  const [city, setCity] = useState("Tiruchirappalli");
  const [pincode, setPincode] = useState("620020");
  const [landmark, setLandmark] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [hasGps, setHasGps] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  // Step 4: Distance Validation State
  const [validatingDistance, setValidatingDistance] = useState(false);
  const [distanceResult, setDistanceResult] = useState<any>(null);
  const [configuredPickupFee, setConfiguredPickupFee] = useState<number>(1);

  // Step 5: Payment State
  const [paymentOrder, setPaymentOrder] = useState<any>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Step 6: Confirmed Booking State
  const [confirmedBooking, setConfirmedBooking] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [draftHydrated, setDraftHydrated] = useState(false);
  const hasRestoredDraftRef = useRef(false);

  // Restore in-tab draft from sessionStorage first (survives calls, app switches, back/forth; clears on tab close)
  useEffect(() => {
    let restored: any = null;
    try {
      const raw = sessionStorage.getItem(BOOK_SERVICE_DRAFT_KEY);
      if (raw) {
        restored = JSON.parse(raw);
        if (restored && typeof restored === "object") {
          hasRestoredDraftRef.current = true;
          if (restored.step) setStep(restored.step);
          if (typeof restored.brand === "string") setBrand(restored.brand);
          if (typeof restored.model === "string") setModel(restored.model);
          if (typeof restored.deviceType === "string") setDeviceType(restored.deviceType);
          if (typeof restored.selectedProblem === "string") setSelectedProblem(restored.selectedProblem);
          if (typeof restored.selectedServiceId === "string") setSelectedServiceId(restored.selectedServiceId);
          if (typeof restored.problemDescription === "string") setProblemDescription(restored.problemDescription);
          if (Array.isArray(restored.deviceImageUrls)) setDeviceImageUrls(restored.deviceImageUrls);
          if (typeof restored.customerName === "string") setCustomerName(restored.customerName);
          if (typeof restored.customerPhone === "string") setCustomerPhone(restored.customerPhone);
          if (typeof restored.customerEmail === "string") setCustomerEmail(restored.customerEmail);
          if (typeof restored.doorNo === "string") setDoorNo(restored.doorNo);
          if (typeof restored.street === "string") setStreet(restored.street);
          if (typeof restored.area === "string") setArea(restored.area);
          if (typeof restored.city === "string") setCity(restored.city);
          if (typeof restored.pincode === "string") setPincode(restored.pincode);
          if (typeof restored.landmark === "string") setLandmark(restored.landmark);
          if (typeof restored.latitude === "number") setLatitude(restored.latitude);
          if (typeof restored.longitude === "number") setLongitude(restored.longitude);
          if (typeof restored.hasGps === "boolean") setHasGps(restored.hasGps);
          if (restored.distanceResult) setDistanceResult(restored.distanceResult);
          if (restored.confirmedBooking) setConfirmedBooking(restored.confirmedBooking);
        }
      }
    } catch {}
    setDraftHydrated(true);

    fetch("/api/services")
      .then((res) => res.json())
      .then((data) => {
        if (data.services && data.services.length > 0) {
          setDbServices(data.services);
          if (!restored?.selectedServiceId) {
            setSelectedServiceId(data.services[0].id);
            setSelectedProblem(data.services[0].name);
          }
        }
      })
      .catch(() => {});

    fetch("/api/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data.settings?.pickupFee !== undefined) {
          setConfiguredPickupFee(Number(data.settings.pickupFee));
        }
      })
      .catch(() => {});

    // Fetch logged-in customer; only pre-fill fields that weren't already restored from draft
    fetch("/api/auth/customer/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.customer) {
          setCustomer(data.customer);
          if (!restored?.customerName) setCustomerName((prev) => prev || data.customer.name || "");
          if (!restored?.customerPhone) setCustomerPhone((prev) => prev || data.customer.phone || "");
          if (!restored?.customerEmail) setCustomerEmail((prev) => prev || data.customer.email || "");

          if (data.customer.addresses && data.customer.addresses.length > 0 && !restored?.doorNo) {
            const defAddr =
              data.customer.addresses.find((a: any) => a.isDefault) ||
              data.customer.addresses[0];
            setDoorNo((prev) => prev || defAddr.doorNo || "");
            setStreet((prev) => prev || defAddr.street || "");
            setArea((prev) => prev || defAddr.area || "");
            setCity((prev) => prev || defAddr.city || "Tiruchirappalli");
            setPincode((prev) => prev || defAddr.pincode || "620020");
            setLandmark((prev) => prev || defAddr.landmark || "");
            if (defAddr.latitude && defAddr.longitude) {
              setLatitude((prev) => prev ?? defAddr.latitude);
              setLongitude((prev) => prev ?? defAddr.longitude);
            }
          }
        }
      })
      .catch(() => {});
  }, []);

  // Save draft to sessionStorage whenever any booking state changes
  useEffect(() => {
    if (!draftHydrated) return;
    try {
      sessionStorage.setItem(
        BOOK_SERVICE_DRAFT_KEY,
        JSON.stringify({
          step,
          brand,
          model,
          deviceType,
          selectedProblem,
          selectedServiceId,
          problemDescription,
          deviceImageUrls,
          customerName,
          customerPhone,
          customerEmail,
          doorNo,
          street,
          area,
          city,
          pincode,
          landmark,
          latitude,
          longitude,
          hasGps,
          distanceResult,
          confirmedBooking,
        })
      );
    } catch {}
  }, [
    draftHydrated,
    step,
    brand,
    model,
    deviceType,
    selectedProblem,
    selectedServiceId,
    problemDescription,
    deviceImageUrls,
    customerName,
    customerPhone,
    customerEmail,
    doorNo,
    street,
    area,
    city,
    pincode,
    landmark,
    latitude,
    longitude,
    hasGps,
    distanceResult,
    confirmedBooking,
  ]);

  const handleResetBookingDraft = () => {
    try {
      sessionStorage.removeItem(BOOK_SERVICE_DRAFT_KEY);
    } catch {}
    setStep(1);
    setBrand("");
    setModel("");
    setDeviceType("Smartphone");
    setProblemDescription("");
    setDeviceImageUrls([]);
    setDistanceResult(null);
    setConfirmedBooking(null);
    setError(null);
  };

  // GPS Auto-detect
  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLatitude(lat);
        setLongitude(lng);
        setHasGps(true);
        setIsLocating(false);
      },
      (err) => {
        console.warn("Location error:", err);
        setIsLocating(false);
        setHasGps(false);
        alert("GPS location unavailable. Distance will be calculated directly from your address and pincode.");
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  // Run distance calculation
  const checkDistance = async (opts: {
    lat?: number | null;
    lng?: number | null;
    hasGps?: boolean;
    doorNo?: string;
    street?: string;
    area?: string;
    city?: string;
    pincode?: string;
  }) => {
    setValidatingDistance(true);
    setError(null);
    try {
      const res = await fetch("/api/distance/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitude: opts.lat,
          longitude: opts.lng,
          hasGps: opts.hasGps,
          doorNo: opts.doorNo,
          street: opts.street,
          area: opts.area,
          city: opts.city,
          pincode: opts.pincode,
        }),
      });
      const data = await res.json();
      setDistanceResult(data);
      if (data.customerLatitude && data.customerLongitude) {
        setLatitude(data.customerLatitude);
        setLongitude(data.customerLongitude);
      }
      if (data.pickupFee !== undefined) {
        setConfiguredPickupFee(Number(data.pickupFee));
      }
      return data;
    } catch {
      setError("Distance validation failed. Please check connection.");
      return null;
    } finally {
      setValidatingDistance(false);
    }
  };

  // Step 3 to Step 4 transition
  const handleProceedToDistance = async () => {
    if (!customerName || !customerPhone || !doorNo || !area || !pincode) {
      setError("Please fill in customer name, 10-digit phone number, address, area, and pincode.");
      return;
    }
    const cleanPhone = customerPhone.replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setError(null);
    const result = await checkDistance({
      lat: latitude,
      lng: longitude,
      hasGps,
      doorNo,
      street,
      area,
      city,
      pincode,
    });
    if (result) {
      setStep(4);
    }
  };

  // Step 5: Proceed to Payment
  const handleProceedToPayment = async () => {
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          brand,
          model,
          deviceType,
          serviceCategoryId: selectedServiceId || undefined,
          problemCategory: selectedProblem,
          problemDescription,
          deviceImageUrls,
          doorNo,
          street,
          area,
          city,
          district: city,
          state: "Tamil Nadu",
          pincode,
          landmark,
          latitude,
          longitude,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to create booking.");
      }

      setConfirmedBooking(data.booking);
      setStep(6);
    } catch (err: any) {
      setError(err.message || "Failed to submit pickup request.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePaymentSuccess = () => {
    setIsPaymentModalOpen(false);
    setStep(6);
  };

  const handleAddImage = () => {
    if (imageInput.trim()) {
      setDeviceImageUrls([...deviceImageUrls, imageInput.trim()]);
      setImageInput("");
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* Page Title */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eff4ff] text-[#155EEF] font-semibold text-xs">
          <Wrench className="w-3.5 h-3.5" />
          <span>Doorstep Mobile Service Workflow</span>
        </div>
        <h1 className="text-3xl font-black text-[#101828] tracking-tight">
          Book a Mobile Repair
        </h1>
        <p className="text-sm text-[#667085] max-w-xl mx-auto">
          Fast doorstep collection within 20 KM, transparent quotes, and certified technician repairs.
        </p>
      </div>

      {/* Guided 6-Step Progress Indicator */}
      <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/90 shadow-xs">
        <div className="flex items-center justify-between text-xs font-bold">
          {[
            { num: 1, label: "Device" },
            { num: 2, label: "Problem" },
            { num: 3, label: "Address" },
            { num: 4, label: "Coverage" },
            { num: 5, label: "Review Request" },
            { num: 6, label: "Requested" },
          ].map((s) => (
            <div
              key={s.num}
              className={`flex flex-col items-center gap-1.5 ${
                step >= s.num ? "text-[#155EEF]" : "text-slate-400"
              }`}
            >
              <div
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  step === s.num
                    ? "bg-[#155EEF] text-white ring-4 ring-[#d1e0ff]"
                    : step > s.num
                    ? "bg-[#12B76A] text-white"
                    : "bg-slate-100 text-slate-400"
                }`}
              >
                {step > s.num ? <CheckCircle2 className="w-4 h-4" /> : s.num}
              </div>
              <span className="hidden sm:inline text-[11px] font-semibold">{s.label}</span>
            </div>
          ))}
        </div>

        {/* Mobile active step pill & progress bar */}
        <div className="mt-3 pt-2.5 border-t border-slate-100 flex sm:hidden items-center justify-between text-xs">
          <span className="font-bold text-[#101828]">
            Step {step} of 6:{" "}
            <span className="text-[#155EEF]">
              {step === 1 && "Device Selection"}
              {step === 2 && "Problem Details"}
              {step === 3 && "Pickup Address"}
              {step === 4 && "Coverage Check"}
              {step === 5 && "Pickup Payment"}
              {step === 6 && "Booking Confirmed"}
            </span>
          </span>
          <span className="font-mono text-[11px] font-bold text-[#155EEF] bg-[#eff4ff] px-2 py-0.5 rounded">
            {Math.round((step / 6) * 100)}%
          </span>
        </div>
      </div>

      {/* Error Alert Box */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ================= STEP 1: SELECT YOUR DEVICE ================= */}
      {step === 1 && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-xl font-black text-[#101828]">Step 1: Select Your Device</h2>
              <p className="text-xs text-[#667085]">
                Provide your mobile brand and device type (model is optional).
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-[#155EEF] bg-[#eff4ff] px-2.5 py-1 rounded-md">
              1 of 6
            </span>
          </div>

          <div className="space-y-5">
            {/* Device Type Selection */}
            <div>
              <label className="block text-xs font-bold text-[#344054] mb-2">Device Type *</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {DEVICE_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setDeviceType(type)}
                    className={`py-3 px-3 rounded-xl border text-xs font-bold text-center transition-all ${
                      deviceType === type
                        ? "border-[#155EEF] bg-[#eff4ff] text-[#155EEF] ring-2 ring-[#d1e0ff]"
                        : "border-slate-200 hover:border-slate-300 text-[#344054] bg-white"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1.5">
                  Mobile Brand *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apple, Samsung, OnePlus, Xiaomi, Vivo"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-sm text-[#101828]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1.5">
                  Mobile Model <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="Optional — e.g. iPhone 15, Galaxy A35 (leave blank if unknown)"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-sm text-[#101828]"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                if (!brand.trim()) {
                  setError("Please enter your mobile brand (e.g. Samsung, Apple).");
                  return;
                }
                setError(null);
                setStep(2);
              }}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all active:scale-95"
            >
              <span>Continue to Problem Details</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ================= STEP 2: SELECT YOUR PROBLEM ================= */}
      {step === 2 && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-xl font-black text-[#101828]">Step 2: Select Your Problem</h2>
              <p className="text-xs text-[#667085]">
                Select the issue category, describe what happened, and upload optional photos.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-[#155EEF] bg-[#eff4ff] px-2.5 py-1 rounded-md">
              2 of 6
            </span>
          </div>

          {/* Image-supported problem category cards */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#344054]">
              Common Problem Category *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(dbServices.length > 0 ? dbServices : PROBLEM_CATEGORIES).map((prob: any) => {
                const photoUrl = getServiceImage(prob.slug, prob.icon);
                const isSelected = selectedServiceId && prob.id ? selectedServiceId === prob.id : selectedProblem === prob.name;
                return (
                  <div
                    key={prob.id}
                    onClick={() => {
                      setSelectedProblem(prob.name);
                      if (prob.id) setSelectedServiceId(prob.id);
                    }}
                    className={`rounded-xl border overflow-hidden cursor-pointer transition-all ${
                      isSelected
                        ? "border-[#155EEF] ring-2 ring-[#d1e0ff] shadow-sm bg-[#eff4ff]/30"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100 relative">
                      <img
                        src={photoUrl}
                        alt={prob.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-2.5 text-center">
                      <p className="text-xs font-bold text-[#101828] line-clamp-1">{prob.name}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Problem Description */}
          <div>
            <label className="block text-xs font-bold text-[#344054] mb-1.5">
              Problem Description *
            </label>
            <textarea
              rows={3}
              required
              placeholder="e.g. Phone dropped, glass cracked, touch working partially, back glass shattered."
              value={problemDescription}
              onChange={(e) => setProblemDescription(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-sm text-[#101828]"
            />
          </div>

          {/* Optional Image Upload */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#344054]">
              Upload Device Image (Optional URL)
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                placeholder="Paste image URL (e.g. Cloudinary link)"
                value={imageInput}
                onChange={(e) => setImageInput(e.target.value)}
                className="flex-1 px-4 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#155EEF]"
              />
              <button
                type="button"
                onClick={handleAddImage}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-[#101828] rounded-xl font-bold text-xs"
              >
                Add Image
              </button>
            </div>
            {deviceImageUrls.length > 0 && (
              <div className="flex gap-2 pt-1">
                {deviceImageUrls.map((url, i) => (
                  <div key={i} className="relative w-14 h-14 rounded-xl border border-slate-200 overflow-hidden bg-slate-100">
                    <img src={url} alt="Uploaded device" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setDeviceImageUrls(deviceImageUrls.filter((_, idx) => idx !== i))}
                      className="absolute top-1 right-1 bg-black/60 rounded-full p-0.5 text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 text-[#344054] hover:bg-slate-50 font-bold text-sm flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!problemDescription.trim()) {
                  setError("Please write a short description of the problem.");
                  return;
                }
                setError(null);
                setStep(3);
              }}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all active:scale-95"
            >
              <span>Continue to Address</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ================= STEP 3: ENTER PICKUP ADDRESS ================= */}
      {step === 3 && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-xl font-black text-[#101828]">Step 3: Enter Pickup Address</h2>
              <p className="text-xs text-[#667085]">
                Tell us where to collect your phone. We calculate actual driving distance from our shop.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-[#155EEF] bg-[#eff4ff] px-2.5 py-1 rounded-md">
              3 of 6
            </span>
          </div>

          {/* Customer Account / Auto-fill Status Banner */}
          {customer ? (
            <div className="p-4 bg-blue-50/80 border border-blue-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 text-blue-950">
                <div className="w-8 h-8 rounded-full bg-[#155EEF] text-white flex items-center justify-center font-black">
                  {customer.name?.charAt(0) || "U"}
                </div>
                <div>
                  <span className="font-bold block">
                    Signed in as {customer.name} ({customer.phone})
                  </span>
                  <span className="text-[11px] text-blue-700">
                    Mobile number auto-verified ✓ Service booking will be linked to your account.
                  </span>
                </div>
              </div>
              <Link
                href="/account"
                className="px-3 py-1.5 rounded-lg border border-blue-300 text-[#155EEF] font-bold text-xs hover:bg-blue-100 transition-colors shrink-0 self-start sm:self-auto"
              >
                View Account
              </Link>
            </div>
          ) : (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-700">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center">
                  <User className="w-4 h-4 text-[#155EEF]" />
                </div>
                <div>
                  <span className="font-bold text-slate-900 block">
                    Have a Mustafa Mobile Account?
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Sign in with Google or Phone to auto-verify your mobile and auto-fill saved addresses.
                  </span>
                </div>
              </div>
              <Link
                href="/account"
                className="px-3.5 py-2 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs transition-colors shrink-0 self-start sm:self-auto shadow-xs"
              >
                Sign In / Register
              </Link>
            </div>
          )}

          {/* Saved Address Quick Selector */}
          {customer?.addresses && customer.addresses.length > 0 && (
            <div className="space-y-1.5 p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
              <span className="text-[11px] font-bold text-slate-700 block">
                Choose from Your Saved Addresses:
              </span>
              <div className="flex flex-wrap gap-2">
                {customer.addresses.map((addr: any) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setDoorNo(addr.doorNo || "");
                      setStreet(addr.street || "");
                      setArea(addr.area || "");
                      setCity(addr.city || "Tiruchirappalli");
                      setPincode(addr.pincode || "620020");
                      setLandmark(addr.landmark || "");
                      if (addr.latitude && addr.longitude) {
                        setLatitude(addr.latitude);
                        setLongitude(addr.longitude);
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl border border-blue-200 bg-white hover:bg-blue-50 text-xs font-bold text-[#155EEF] flex items-center gap-1.5 shadow-xs transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{addr.label || "Saved"} ({addr.area || addr.city})</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* GPS Quick Capture */}
          <div className="bg-[#eff4ff] border border-[#d1e0ff] rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#155EEF] text-white flex items-center justify-center shrink-0">
                <Navigation className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#101828]">Auto-Detect GPS Location</h4>
                <p className="text-xs text-[#344054]">
                  Capture device coordinates for precise 20 KM routing.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleGetLocation}
              disabled={isLocating}
              className="px-4 py-2 rounded-xl bg-white border border-[#d1e0ff] text-[#155EEF] font-bold text-xs hover:bg-blue-50 shadow-xs flex items-center gap-2 shrink-0 disabled:opacity-50"
            >
              {isLocating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Locating...</span>
                </>
              ) : (
                <>
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Use Current GPS</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#344054] mb-1.5">
                Customer Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Azarudeen"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-sm text-[#101828]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-[#344054]">
                  Mobile Number *
                </label>
                <span className="text-[11px] text-slate-500 font-medium">
                  Direct Contact & Updates
                </span>
              </div>

              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400">
                  +91
                </span>
                <input
                  type="tel"
                  maxLength={10}
                  required
                  placeholder="9826012345"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  className="w-full pl-12 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-mono font-medium focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-[#101828]"
                />
              </div>
              <p className="text-[11px] text-[#667085] mt-1">
                Enter your 10-digit mobile number. Our technician will call you before arrival.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#344054] mb-1.5">
                Door Number / House / Apartment *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Door No. 12, Floor 2, Rose Apartments"
                value={doorNo}
                onChange={(e) => setDoorNo(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-sm text-[#101828]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#344054] mb-1.5">
                Area / Locality *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Subramaniyapuram, K.K. Nagar"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-sm text-[#101828]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#344054] mb-1.5">
                Pincode *
              </label>
              <input
                type="text"
                maxLength={6}
                required
                placeholder="e.g. 620020"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-sm text-[#101828]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#344054] mb-1.5">
                Landmark (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Near PKM Sports / Opposite Bus Stand"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-sm text-[#101828]"
              />
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 text-[#344054] hover:bg-slate-50 font-bold text-sm flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={handleProceedToDistance}
              disabled={validatingDistance}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all active:scale-95 disabled:opacity-50"
            >
              {validatingDistance ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Checking 20 KM Availability...</span>
                </>
              ) : (
                <>
                  <span>Check Service Availability</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ================= STEP 4: CHECK SERVICE AVAILABILITY ================= */}
      {step === 4 && distanceResult && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-xl font-black text-[#101828]">Step 4: Service Availability Result</h2>
              <p className="text-xs text-[#667085]">
                Calculated driving distance from Mustafa Mobile Shop.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-[#155EEF] bg-[#eff4ff] px-2.5 py-1 rounded-md">
              4 of 6
            </span>
          </div>

          {/* Scenario A: Up to 20 KM -> Eligible */}
          {distanceResult.allowed ? (
            <div className="space-y-6">
              <div className="p-6 bg-[#edfcf2] border border-[#a6f4c5] rounded-2xl flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#12B76A] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-black text-[#027A48]">
                    Doorstep Pickup & Delivery is Available!
                  </h3>
                  <p className="text-sm text-[#05603A]">
                    Your address is <strong>{distanceResult.distanceKm} KM</strong> from Mustafa Mobile shop (within our 20 KM service limit).
                  </p>
                  <p className="text-xs text-[#027A48]">
                    Estimated Technician Arrival Time: ~{distanceResult.durationMinutes} minutes.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 bg-[#f8fafc]">
                  <span className="text-xs font-bold text-[#667085] uppercase tracking-wider">
                    Customer Address
                  </span>
                  <p className="font-bold text-[#101828] text-sm mt-1">
                    {doorNo}, {area}, {pincode}
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-slate-200 bg-[#f8fafc]">
                  <span className="text-xs font-bold text-[#667085] uppercase tracking-wider">
                    Shop Origin
                  </span>
                  <p className="font-bold text-[#101828] text-sm mt-1">
                    Mustafa Mobile, Trichy
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-[#d1e0ff] bg-[#eff4ff]">
                  <span className="text-xs font-bold text-[#155EEF] uppercase tracking-wider">
                    Doorstep Pickup Fee
                  </span>
                  <p className="font-black text-[#101828] text-base mt-1">
                    {formatINR(configuredPickupFee)}
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 text-[#344054] hover:bg-slate-50 font-bold text-sm flex items-center justify-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Change Address</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(5)}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all active:scale-95"
                >
                  <span>Review & Request Pickup</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            /* Scenario B: Above 20 KM -> Message Requiring Shop Visit */
            <div className="space-y-6">
              <div className="p-6 bg-amber-50 border-2 border-amber-300 rounded-2xl flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#F79009] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-black text-amber-950">
                    Distance Exceeds 20 KM ({distanceResult.distanceKm} KM)
                  </h3>
                  <p className="text-sm text-amber-900 font-medium whitespace-pre-line leading-relaxed">
                    Sorry! Our doorstep pickup and delivery service is currently available only within 20 KM of Mustafa Mobile.
                    {"\n\n"}
                    Please visit our shop to get your device serviced.
                  </p>
                </div>
              </div>

              {/* Shop Visit Card */}
              <div className="bg-[#101828] text-white p-6 rounded-2xl border border-slate-800 space-y-4">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#F79009]" />
                  <h4 className="font-bold text-base text-white">Mustafa Mobile Physical Shop</h4>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {distanceResult.shopAddress}
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <a
                    href={distanceResult.directionsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2.5 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-all"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>Open Google Maps Directions</span>
                  </a>
                  <a
                    href="tel:+916380166056"
                    className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center gap-2 transition-all"
                  >
                    <Phone className="w-4 h-4 text-[#12B76A]" />
                    <span>Contact Shop (+91 63801 66056)</span>
                  </a>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 text-[#344054] hover:bg-slate-50 font-bold text-sm flex items-center justify-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Try Another Address</span>
                </button>
                <Link
                  href="/contact"
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#101828] text-white font-bold text-sm text-center flex items-center justify-center"
                >
                  View Shop Location
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= STEP 5: REVIEW & SUBMIT PICKUP REQUEST ================= */}
      {step === 5 && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-xl font-black text-[#101828]">Step 5: Review & Request Pickup</h2>
              <p className="text-xs text-[#667085]">
                Submit your pickup request first. Our admin will call you to confirm and accept or reject the pickup.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-[#155EEF] bg-[#eff4ff] px-2.5 py-1 rounded-md">
              5 of 6
            </span>
          </div>

          {/* Clean Price Breakdown */}
          <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
            <div className="p-4 bg-[#f8fafc] flex items-center justify-between">
              <div>
                <span className="font-bold text-[#101828] text-sm">Doorstep Device Pickup Charge</span>
                <p className="text-xs text-[#667085]">
                  {distanceResult?.distanceKm || 5.0} KM from Mustafa Mobile Shop (Pay after admin confirmation)
                </p>
              </div>
              <span className="text-base font-black text-[#101828]">{formatINR(configuredPickupFee)}</span>
            </div>

            <div className="p-4 flex items-center justify-between text-[#344054]">
              <div>
                <span className="text-sm font-medium">Admin Confirmation Call</span>
                <p className="text-xs text-[#667085]">Admin calls +91 {customerPhone} to confirm issue & pickup slot</p>
              </div>
              <span className="text-xs font-bold text-[#155EEF] uppercase tracking-wider bg-[#eff4ff] px-2.5 py-1 rounded-md">
                Step 1: Call & Confirm
              </span>
            </div>

            <div className="p-4 flex items-center justify-between text-[#344054]">
              <div>
                <span className="text-sm font-medium">Device Inspection & Repair Charges</span>
                <p className="text-xs text-[#667085]">
                  Quotation sent after inspection; approved by you before fixing
                </p>
              </div>
              <span className="text-xs font-semibold text-[#667085] italic">
                Quoted after check
              </span>
            </div>

            <div className="p-5 bg-[#eff4ff] flex items-center justify-between border-t-2 border-slate-200">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#667085]">
                  Amount Payable Now
                </span>
                <p className="text-2xl font-black text-[#101828]">₹0.00</p>
              </div>
              <div className="text-right">
                <span className="text-xs text-[#667085]">Pickup Fee After Confirmation</span>
                <p className="text-xs font-bold text-[#155EEF]">{formatINR(configuredPickupFee)} (Online or at Doorstep)</p>
              </div>
            </div>
          </div>

          {/* Policy reassurance */}
          <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-xl text-[#344054] text-xs leading-relaxed space-y-1">
            <p className="font-bold text-[#101828]">How Pickup Confirmation Works:</p>
            <p>• Submit your pickup request with ₹0 upfront.</p>
            <p>• Our admin will receive your request, call <strong>+91 {customerPhone}</strong> to confirm details, and either <strong>Accept</strong> or <strong>Reject</strong> the pickup.</p>
            <p>• You can track the admin&apos;s decision live in your Account or Track page.</p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setStep(4)}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 text-[#344054] hover:bg-slate-50 font-bold text-sm flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={handleProceedToPayment}
              disabled={isSubmitting}
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all active:scale-95 disabled:opacity-50 text-center"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting Request...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Submit Pickup Request</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ================= STEP 6: REQUEST SUBMITTED ================= */}
      {step === 6 && confirmedBooking && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 border border-slate-200 shadow-sm space-y-6 sm:space-y-8">
          <div className="text-center space-y-2.5 sm:space-y-3">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#eff4ff] text-[#155EEF] flex items-center justify-center mx-auto shadow-xs">
              <Phone className="w-7 h-7 sm:w-8 sm:h-8" />
            </div>
            <div>
              <span className="inline-block px-3.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[11px] sm:text-xs uppercase tracking-wider">
                Awaiting Admin Confirmation Call
              </span>
            </div>
            <h2 className="text-xl sm:text-3xl font-black text-[#101828] tracking-tight">
              {confirmedBooking.bookingNumber}
            </h2>
            <p className="text-xs sm:text-sm text-[#667085] max-w-md mx-auto leading-relaxed">
              Your pickup request for <strong>{brand} {model}</strong> has been sent to Mustafa Mobiles. Our admin will call you on <strong className="whitespace-nowrap">+91 {customerPhone}</strong> to confirm and accept or reject your pickup.
            </p>
          </div>

          {/* Printable Receipt Card */}
          <div className="border border-slate-200 rounded-2xl p-4 sm:p-6 bg-[#f8fafc] space-y-4 sm:space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-200 pb-3.5">
              <div>
                <span className="text-[11px] font-bold text-[#667085] uppercase tracking-wider block">
                  Mustafa Mobile Pickup Request
                </span>
                <h3 className="font-black text-[#101828] text-base sm:text-lg mt-0.5">
                  Booking #{confirmedBooking.bookingNumber}
                </h3>
              </div>
              <span className="self-start sm:self-auto whitespace-nowrap px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[11px]">
                AWAITING ADMIN CALL
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4 text-xs">
              <div className="flex items-center justify-between sm:block py-1.5 sm:py-0 border-b border-slate-200/70 sm:border-b-0">
                <span className="text-[#667085]">Customer Name</span>
                <p className="font-bold text-[#101828] sm:mt-0.5">{customerName}</p>
              </div>
              <div className="flex items-center justify-between sm:block py-1.5 sm:py-0 border-b border-slate-200/70 sm:border-b-0">
                <span className="text-[#667085]">Mobile Number</span>
                <p className="font-mono font-bold text-[#101828] sm:mt-0.5 whitespace-nowrap">+91 {customerPhone}</p>
              </div>
              <div className="flex items-center justify-between sm:block py-1.5 sm:py-0 border-b border-slate-200/70 sm:border-b-0">
                <span className="text-[#667085]">Device</span>
                <p className="font-bold text-[#101828] sm:mt-0.5">{brand} {model}</p>
              </div>
              <div className="flex items-center justify-between sm:block py-1.5 sm:py-0 border-b border-slate-200/70 sm:border-b-0">
                <span className="text-[#667085]">Distance</span>
                <p className="font-bold text-[#101828] sm:mt-0.5">{confirmedBooking.distanceKm} KM</p>
              </div>
              <div className="flex items-center justify-between sm:block py-1.5 sm:py-0 border-b border-slate-200/70 sm:border-b-0">
                <span className="text-[#667085]">Pickup Fee</span>
                <p className="font-bold text-[#101828] sm:mt-0.5 text-right sm:text-left">
                  {formatINR(confirmedBooking.pickupFee || configuredPickupFee)}{" "}
                  <span className="text-[11px] font-medium text-[#667085]">(After Confirmation)</span>
                </p>
              </div>
              <div className="flex items-center justify-between sm:block py-1.5 sm:py-0 border-b border-slate-200/70 sm:border-b-0">
                <span className="text-[#667085]">Status</span>
                <p className="font-bold text-amber-700 sm:mt-0.5 whitespace-nowrap">AWAITING CONFIRMATION</p>
              </div>
              <div className="sm:col-span-2 lg:col-span-3 pt-1 sm:pt-0">
                <span className="text-[#667085] block">Pickup Address</span>
                <p className="font-bold text-[#101828] mt-0.5 leading-relaxed">
                  {doorNo}, {street ? `${street}, ` : ""}{area}, {city} - {pincode}
                </p>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row items-center gap-3 justify-center">
            <Link
              href={`/track?bookingNumber=${confirmedBooking.bookingNumber}&phone=${customerPhone}`}
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-sm shadow-sm transition-all text-center flex items-center justify-center gap-2"
            >
              <span>Track Booking</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <button
              type="button"
              onClick={() => window.print()}
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-[#344054] font-bold text-sm transition-all flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>Print Receipt</span>
            </button>

            <button
              type="button"
              onClick={handleResetBookingDraft}
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl border border-[#155EEF] text-[#155EEF] hover:bg-[#eff4ff] font-bold text-sm transition-all text-center"
            >
              Book Another Service
            </button>

            <Link
              href="/"
              onClick={() => {
                try {
                  sessionStorage.removeItem(BOOK_SERVICE_DRAFT_KEY);
                } catch {}
              }}
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#101828] font-bold text-sm transition-all text-center"
            >
              Back to Home
            </Link>
          </div>
        </div>
      )}

      {/* Verified Dynamic Payment Modal */}
      {isPaymentModalOpen && paymentOrder && (
        <PaymentModal
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
          orderData={{
            amount: paymentOrder.amount,
            paymentType: "PICKUP_FEE",
            gatewayOrderId: paymentOrder.gatewayOrderId,
            bookingNumber: confirmedBooking?.bookingNumber,
            title: "Doorstep Pickup Fee",
            customerPhone: customerPhone,
            customerName: customerName,
            customerUpiId: confirmedBooking?.customerUpiId,
            businessUpiId: paymentOrder.businessUpiId,
            bankName: paymentOrder.bankName,
            bankAccountName: paymentOrder.bankAccountName,
          }}
          onSuccess={handlePaymentSuccess}
        />
      )}
    </div>
  );
}
