"use client";

import { PageHeader } from "@/components/PageHeader";
import React, { useState, useEffect, useRef } from "react";
import { PaymentModal } from "@/components/PaymentModal";
import { AlertTriangle } from "lucide-react";
import { StepProgress } from "@/components/booking/StepProgress";
import { DeviceStep } from "@/components/booking/DeviceStep";
import { ProblemStep } from "@/components/booking/ProblemStep";
import { AddressStep } from "@/components/booking/AddressStep";
import { CoverageStep } from "@/components/booking/CoverageStep";
import { ReviewStep } from "@/components/booking/ReviewStep";
import { ConfirmationStep } from "@/components/booking/ConfirmationStep";
import { BOOK_SERVICE_DRAFT_KEY, PROBLEM_CATEGORIES } from "@/components/booking/constants";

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
      if (!res.ok) {
        setError(data.error || "Distance check failed. Please check the address.");
        return null;
      }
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
    if (!customerName || !customerPhone || !doorNo || !area || !city.trim() || !pincode) {
      setError("Please fill in customer name, 10-digit phone number, address, area, city, and pincode.");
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
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8 overflow-x-clip">
      <PageHeader title="Book a repair">
        Six short steps. We call to confirm, then collect your phone within 20 KM.
      </PageHeader>

      {/* Guided 6-Step Progress Indicator */}
      <StepProgress
        step={step}
      />

      {/* Error Alert Box */}
      {error && (
        <div role="alert" className="rise sticky top-20 z-30 shadow-md p-4 bg-red-50 border border-red-200 rounded-xl text-red-800 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ================= STEP 1: SELECT YOUR DEVICE ================= */}
      {step === 1 && (
        <DeviceStep
          deviceType={deviceType}
          setDeviceType={setDeviceType}
          brand={brand}
          setBrand={setBrand}
          model={model}
          setModel={setModel}
          setError={setError}
          setStep={setStep}
        />
      )}

      {/* ================= STEP 2: SELECT YOUR PROBLEM ================= */}
      {step === 2 && (
        <ProblemStep
          dbServices={dbServices}
          selectedServiceId={selectedServiceId}
          setSelectedServiceId={setSelectedServiceId}
          selectedProblem={selectedProblem}
          setSelectedProblem={setSelectedProblem}
          problemDescription={problemDescription}
          setProblemDescription={setProblemDescription}
          imageInput={imageInput}
          setImageInput={setImageInput}
          handleAddImage={handleAddImage}
          deviceImageUrls={deviceImageUrls}
          setDeviceImageUrls={setDeviceImageUrls}
          setError={setError}
          setStep={setStep}
        />
      )}

      {/* ================= STEP 3: ENTER PICKUP ADDRESS ================= */}
      {step === 3 && (
        <AddressStep
          customer={customer}
          customerName={customerName}
          setCustomerName={setCustomerName}
          customerPhone={customerPhone}
          setCustomerPhone={setCustomerPhone}
          doorNo={doorNo}
          setDoorNo={(v) => { setHasGps(false); setLatitude(null); setLongitude(null); setDoorNo(v); }}
          street={street}
          setStreet={(v) => { setHasGps(false); setLatitude(null); setLongitude(null); setStreet(v); }}
          area={area}
          setArea={(v) => { setHasGps(false); setLatitude(null); setLongitude(null); setArea(v); }}
          city={city}
          setCity={(v) => { setHasGps(false); setLatitude(null); setLongitude(null); setCity(v); }}
          pincode={pincode}
          setPincode={(v) => { setHasGps(false); setLatitude(null); setLongitude(null); setPincode(v); }}
          landmark={landmark}
          setLandmark={setLandmark}
          setLatitude={setLatitude}
          setLongitude={setLongitude}
          handleGetLocation={handleGetLocation}
          isLocating={isLocating}
          handleProceedToDistance={handleProceedToDistance}
          validatingDistance={validatingDistance}
          setStep={setStep}
        />
      )}

      {/* ================= STEP 4: CHECK SERVICE AVAILABILITY ================= */}
      {step === 4 && distanceResult && (
        <CoverageStep
          distanceResult={distanceResult}
          doorNo={doorNo}
          area={area}
          pincode={pincode}
          configuredPickupFee={configuredPickupFee}
          setStep={setStep}
        />
      )}

      {/* ================= STEP 5: REVIEW & SUBMIT PICKUP REQUEST ================= */}
      {step === 5 && (
        <ReviewStep
          distanceResult={distanceResult}
          configuredPickupFee={configuredPickupFee}
          customerPhone={customerPhone}
          handleProceedToPayment={handleProceedToPayment}
          isSubmitting={isSubmitting}
          setStep={setStep}
        />
      )}

      {/* ================= STEP 6: REQUEST SUBMITTED ================= */}
      {step === 6 && confirmedBooking && (
        <ConfirmationStep
          confirmedBooking={confirmedBooking}
          brand={brand}
          model={model}
          customerName={customerName}
          customerPhone={customerPhone}
          configuredPickupFee={configuredPickupFee}
          doorNo={doorNo}
          street={street}
          area={area}
          city={city}
          pincode={pincode}
          handleResetBookingDraft={handleResetBookingDraft}
        />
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
