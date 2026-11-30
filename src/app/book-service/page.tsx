"use client";

import React, { useState, useEffect } from "react";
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

  // Customer Phone OTP Verification Engine
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpSuccessMsg, setOtpSuccessMsg] = useState<string | null>(null);
  const [demoOtpNotice, setDemoOtpNotice] = useState<string | null>(null);
  const [otpCountdown, setOtpCountdown] = useState(0);
  const [verificationToken, setVerificationToken] = useState("");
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

  // Load services and shop settings on mount
  useEffect(() => {
    fetch("/api/services")
      .then((res) => res.json())
      .then((data) => {
        if (data.services && data.services.length > 0) {
          setDbServices(data.services);
          setSelectedServiceId(data.services[0].id);
          setSelectedProblem(data.services[0].name);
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

    // Fetch logged-in customer for auto-fill & verified status
    fetch("/api/auth/customer/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.customer) {
          setCustomer(data.customer);
          setCustomerName(data.customer.name || "");
          setCustomerPhone(data.customer.phone || "");
          setCustomerEmail(data.customer.email || "");
          setIsPhoneVerified(true);
          setOtpSuccessMsg("Customer account authenticated. Mobile verified ✓");

          if (data.customer.addresses && data.customer.addresses.length > 0) {
            const defAddr =
              data.customer.addresses.find((a: any) => a.isDefault) ||
              data.customer.addresses[0];
            setDoorNo(defAddr.doorNo || "");
            setStreet(defAddr.street || "");
            setArea(defAddr.area || "");
            setCity(defAddr.city || "Tiruchirappalli");
            setPincode(defAddr.pincode || "620020");
            setLandmark(defAddr.landmark || "");
            if (defAddr.latitude && defAddr.longitude) {
              setLatitude(defAddr.latitude);
              setLongitude(defAddr.longitude);
            }
          }
        }
      })
      .catch(() => {});
  }, []);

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

  // OTP Countdown timer
  useEffect(() => {
    let timer: any;
    if (otpCountdown > 0) {
      timer = setTimeout(() => setOtpCountdown(otpCountdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [otpCountdown]);

  // Request 6-digit OTP from server
  const handleSendOtp = async () => {
    const cleanDigits = customerPhone.replace(/\D/g, "");
    if (cleanDigits.length !== 10) {
      setOtpError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    setIsSendingOtp(true);
    setOtpError(null);
    setOtpSuccessMsg(null);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: cleanDigits }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to send OTP.");
      }
      setOtpSent(true);
      setOtpCountdown(30);
      setDemoOtpNotice(data.demoOtp ? `Verification Security Code: ${data.demoOtp}` : null);
      setOtpSuccessMsg(`OTP sent to +91 ${cleanDigits}`);
      setError(null);
    } catch (err: any) {
      setOtpError(err.message || "Failed to send OTP.");
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Verify entered 6-digit OTP
  const handleVerifyOtp = async () => {
    const cleanDigits = customerPhone.replace(/\D/g, "");
    const cleanOtp = otpCode.replace(/\D/g, "").slice(0, 6);

    if (cleanOtp.length !== 6) {
      setOtpError("Please enter the complete 6-digit verification code.");
      return;
    }

    setIsVerifyingOtp(true);
    setOtpError(null);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: cleanDigits,
          otp: cleanOtp,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Incorrect OTP code. Please try again.");
      }

      setIsPhoneVerified(true);
      setVerificationToken(data.verificationToken || "");
      setOtpSuccessMsg("Mobile Number Verified Successfully! ✓");
      setDemoOtpNotice(null);
      setOtpError(null);
      setError(null);
    } catch (err: any) {
      setOtpError(err.message || "Failed to verify OTP.");
    } finally {
      setIsVerifyingOtp(false);
    }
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

    if (!isPhoneVerified) {
      setError("Mobile verification required: Please click 'Send OTP' and verify your 10-digit phone number to prevent fake bookings.");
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
          phoneVerified: isPhoneVerified,
          verificationToken,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to create booking.");
      }

      setConfirmedBooking(data.booking);
      setPaymentOrder(data.paymentOrder);
      setIsPaymentModalOpen(true);
    } catch (err: any) {
      setError(err.message || "Failed to initiate booking payment.");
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
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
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
            { num: 5, label: "Pickup Fee" },
            { num: 6, label: "Confirmed" },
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
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-xl font-black text-[#101828]">Step 1: Select Your Device</h2>
              <p className="text-xs text-[#667085]">
                Provide your mobile brand, model, and device type.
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
                  Mobile Model *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. iPhone 15 Pro, Galaxy S23 Ultra, Nord CE 4"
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
                if (!brand.trim() || !model.trim()) {
                  setError("Please enter both the mobile brand and model.");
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
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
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
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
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
                  Mobile Number (OTP Verification) *
                </label>
                {isPhoneVerified ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Verified ✓
                  </span>
                ) : (
                  <span className="text-[10px] text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                    Verification Required
                  </span>
                )}
              </div>

              <div className="relative">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">
                      +91
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      required
                      placeholder="9826012345"
                      value={customerPhone}
                      disabled={isPhoneVerified}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value.replace(/\D/g, "").slice(0, 10));
                        if (isPhoneVerified) {
                          setIsPhoneVerified(false);
                          setOtpSent(false);
                          setOtpCode("");
                          setVerificationToken("");
                          setDemoOtpNotice(null);
                        }
                      }}
                      className={`w-full pl-11 pr-4 py-2.5 rounded-xl border text-sm font-mono font-medium focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-[#101828] ${
                        isPhoneVerified
                          ? "bg-emerald-50/50 border-emerald-300 text-emerald-950"
                          : "border-slate-300 bg-white"
                      }`}
                    />
                  </div>

                  {!isPhoneVerified ? (
                    <button
                      type="button"
                      disabled={isSendingOtp || customerPhone.replace(/\D/g, "").length < 10 || otpCountdown > 0}
                      onClick={handleSendOtp}
                      className="px-3.5 py-2.5 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs shadow-xs disabled:opacity-50 shrink-0 transition-all flex items-center gap-1.5"
                    >
                      {isSendingOtp ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Sending...</span>
                        </>
                      ) : otpCountdown > 0 ? (
                        <span>Resend ({otpCountdown}s)</span>
                      ) : otpSent ? (
                        <span>Resend OTP</span>
                      ) : (
                        <span>Send OTP</span>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setIsPhoneVerified(false);
                        setOtpSent(false);
                        setOtpCode("");
                        setVerificationToken("");
                        setDemoOtpNotice(null);
                      }}
                      className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 shrink-0"
                    >
                      Change
                    </button>
                  )}
                </div>
              </div>

              {/* OTP Verification Input Box */}
              {!isPhoneVerified && otpSent && (
                <div className="mt-2.5 p-3.5 bg-slate-50 border border-blue-200 rounded-2xl space-y-2.5 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#101828]">
                      Enter 6-Digit OTP:
                    </span>
                    <span className="text-[11px] text-[#667085]">
                      Sent to +91 {customerPhone}
                    </span>
                  </div>

                  {demoOtpNotice && (
                    <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center justify-between">
                      <span className="font-semibold">{demoOtpNotice}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const code = demoOtpNotice.replace(/\D/g, "");
                          if (code) setOtpCode(code);
                        }}
                        className="text-[11px] font-bold text-emerald-700 underline"
                      >
                        Auto-Fill
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="• • • • • •"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      className="flex-1 px-4 py-2 rounded-xl border border-slate-300 text-center font-mono font-black text-base tracking-widest focus:outline-none focus:ring-2 focus:ring-[#155EEF] bg-white text-[#101828]"
                    />
                    <button
                      type="button"
                      disabled={isVerifyingOtp || otpCode.length !== 6}
                      onClick={handleVerifyOtp}
                      className="px-4 py-2 rounded-xl bg-[#12B76A] hover:bg-[#027A48] text-white font-bold text-xs shadow-xs disabled:opacity-50 shrink-0 flex items-center gap-1.5"
                    >
                      {isVerifyingOtp ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ShieldCheck className="w-3.5 h-3.5" />
                      )}
                      <span>Verify Code</span>
                    </button>
                  </div>

                  {otpError && (
                    <p className="text-[11px] text-red-600 font-semibold">{otpError}</p>
                  )}
                  {otpSuccessMsg && (
                    <p className="text-[11px] text-emerald-700 font-semibold">{otpSuccessMsg}</p>
                  )}
                </div>
              )}

              {isPhoneVerified && (
                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-700 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-[#12B76A]" />
                  <span>Verified authentic customer. Ready to proceed.</span>
                </div>
              )}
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
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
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
                  <span>Continue to Pickup Payment</span>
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

      {/* ================= STEP 5: PICKUP PAYMENT ================= */}
      {step === 5 && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-xl font-black text-[#101828]">Step 5: Pickup Fee Payment</h2>
              <p className="text-xs text-[#667085]">
                Clear fee breakdown. Repair charges are confirmed only after inspection & your approval.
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
                  {distanceResult?.distanceKm || 5.0} KM from Mustafa Mobile Shop
                </p>
              </div>
              <span className="text-base font-black text-[#101828]">{formatINR(configuredPickupFee)}</span>
            </div>

            <div className="p-4 flex items-center justify-between text-[#344054]">
              <div>
                <span className="text-sm font-medium">Device Inspection & Diagnostics</span>
                <p className="text-xs text-[#667085]">Conducted by master technician at shop</p>
              </div>
              <span className="text-xs font-bold text-[#12B76A] uppercase tracking-wider bg-[#edfcf2] px-2.5 py-1 rounded-md">
                Included / Free
              </span>
            </div>

            <div className="p-4 flex items-center justify-between text-[#344054]">
              <div>
                <span className="text-sm font-medium">Additional Repair & Spare Parts Charges</span>
                <p className="text-xs text-[#667085]">
                  Quotation sent after inspection; approved by you before fixing
                </p>
              </div>
              <span className="text-xs font-semibold text-[#667085] italic">
                To be confirmed
              </span>
            </div>

            <div className="p-5 bg-[#eff4ff] flex items-center justify-between border-t-2 border-slate-200">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#667085]">
                  Total Pickup Payment Due Now
                </span>
                <p className="text-2xl font-black text-[#101828]">{formatINR(configuredPickupFee)}</p>
              </div>
              <div className="text-right">
                <span className="text-xs text-[#667085]">Settles To</span>
                <p className="text-xs font-bold text-[#155EEF]">Mustafa Mobile (City Union Bank)</p>
              </div>
            </div>
          </div>

          {/* Policy reassurance */}
          <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-xl text-[#344054] text-xs leading-relaxed space-y-1">
            <p className="font-bold text-[#101828]">Customer Guarantee:</p>
            <p>• Initial pickup fee is collected upfront to confirm pickup dispatch.</p>
            <p>• We never charge for repairs without your written quotation approval.</p>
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
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4 shrink-0" />
                  <span>Pay Pickup Fee & Confirm Booking ({formatINR(configuredPickupFee)})</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ================= STEP 6: CONFIRMATION ================= */}
      {step === 6 && confirmedBooking && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-8">
          <div className="text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-[#edfcf2] text-[#12B76A] flex items-center justify-center mx-auto shadow-xs">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <span className="px-3 py-1 rounded-full bg-[#edfcf2] text-[#12B76A] font-bold text-xs uppercase tracking-wider">
              Pickup Fee Paid & Confirmed
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#101828]">
              {confirmedBooking.bookingNumber}
            </h2>
            <p className="text-xs sm:text-sm text-[#667085] max-w-md mx-auto">
              Your service request is confirmed! The technician will collect your {brand} {model} from your doorstep.
            </p>
          </div>

          {/* Printable Receipt Card */}
          <div className="border border-slate-200 rounded-2xl p-6 bg-[#f8fafc] space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-xs font-bold text-[#667085] uppercase tracking-wider">
                  Mustafa Mobile Receipt
                </span>
                <h3 className="font-black text-[#101828] text-base">
                  Booking #{confirmedBooking.bookingNumber}
                </h3>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#edfcf2] text-[#12B76A] font-bold text-xs">
                PAID {formatINR(confirmedBooking.pickupFee || configuredPickupFee)}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-[#667085]">Customer Name</span>
                <p className="font-bold text-[#101828] mt-0.5">{customerName}</p>
              </div>
              <div>
                <span className="text-[#667085]">Mobile Number</span>
                <p className="font-bold text-[#101828] mt-0.5">+91 {customerPhone}</p>
              </div>
              <div>
                <span className="text-[#667085]">Device</span>
                <p className="font-bold text-[#101828] mt-0.5">{brand} {model}</p>
              </div>
              <div>
                <span className="text-[#667085]">Distance</span>
                <p className="font-bold text-[#101828] mt-0.5">{confirmedBooking.distanceKm} KM</p>
              </div>
              <div>
                <span className="text-[#667085]">Pickup Payment</span>
                <p className="font-bold text-[#12B76A] mt-0.5">Verified Online</p>
              </div>
              <div>
                <span className="text-[#667085]">Status</span>
                <p className="font-bold text-[#155EEF] mt-0.5">PICKUP SCHEDULED</p>
              </div>
              <div className="col-span-2 sm:col-span-3">
                <span className="text-[#667085]">Pickup Address</span>
                <p className="font-bold text-[#101828] mt-0.5">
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

            <Link
              href="/"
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
