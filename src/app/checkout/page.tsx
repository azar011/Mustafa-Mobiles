"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useCart } from "@/context/CartContext";
import { formatINR } from "@/lib/utils";
import { PaymentModal } from "@/components/PaymentModal";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  MapPin,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Navigation,
  Truck,
  Building2,
  Printer,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-slate-600" role="status">Loading checkout...</p>
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}

const CHECKOUT_DRAFT_KEY = "mm_checkout_draft";

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const couponFromUrl = searchParams.get("coupon") || "";

  const { items, customer: authCustomer, authLoading, openLoginModal, subtotal, clearCart } = useCart();

  // Delivery options: 'DELIVERY' | 'STORE_PICKUP'
  const [deliveryType, setDeliveryType] = useState<"DELIVERY" | "STORE_PICKUP">("DELIVERY");
  const [draftHydrated, setDraftHydrated] = useState(false);
  const restoredDraftRef = useRef(false);

  // Customer state
  const [customer, setCustomer] = useState<any>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");

  // Auto-fetch logged in customer on mount / auth change to pre-fill details (without clobbering an active session draft)
  useEffect(() => {
    if (!authCustomer?.id) {
      setCustomer(null);
      return;
    }
    fetch("/api/auth/customer/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.customer) {
          setCustomer(data.customer);
          setCustomerName((prev) => prev || data.customer.name || "");
          setCustomerPhone((prev) => prev || data.customer.phone || "");
          setCustomerEmail((prev) => prev || data.customer.email || "");

          if (restoredDraftRef.current) {
            return;
          }

          if (data.customer.addresses && data.customer.addresses.length > 0) {
            const defAddr =
              data.customer.addresses.find((a: any) => a.isDefault) ||
              data.customer.addresses[0];
            setDoorNo(defAddr.doorNo || "");
            setStreet(defAddr.street || "");
            setArea(defAddr.area || "");
            setCity(defAddr.city || "");
            setDistrict(defAddr.district || "");
            setPincode(defAddr.pincode || "");
            if (defAddr.latitude && defAddr.longitude) {
              setLatitude(defAddr.latitude);
              setLongitude(defAddr.longitude);
            }
            checkDeliveryDistance({
              lat: defAddr.latitude,
              lng: defAddr.longitude,
              hasGps: Boolean(defAddr.latitude && defAddr.longitude),
              doorNo: defAddr.doorNo,
              street: defAddr.street,
              area: defAddr.area,
              city: defAddr.city,
              pincode: defAddr.pincode,
            });
          } else {
            // New user with no saved addresses: start blank until they provide an address
            setDoorNo("");
            setStreet("");
            setArea("");
            setCity("");
            setDistrict("");
            setPincode("");
            setLatitude(null);
            setLongitude(null);
            setDistanceInfo(null);
          }
        }
      })
      .catch(() => {});
  }, [authCustomer?.id]);

  // Address state (starts blank for new users until they enter an address)
  const [doorNo, setDoorNo] = useState("");
  const [street, setStreet] = useState("");
  const [area, setArea] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [pincode, setPincode] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [hasGps, setHasGps] = useState(false);
  const [notes, setNotes] = useState("");
  const [addressSavedMsg, setAddressSavedMsg] = useState<string | null>(null);

  // Distance validation state
  const [validatingDistance, setValidatingDistance] = useState(false);
  const [distanceInfo, setDistanceInfo] = useState<any>(null);
  const [isLocating, setIsLocating] = useState(false);

  // Admin-configured delivery charge & coupon state
  const [baseDeliveryFee, setBaseDeliveryFee] = useState(40);
  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState(999);
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);

  useEffect(() => {
    fetch("/api/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data?.settings) {
          if (data.settings.baseDeliveryFee !== undefined) {
            setBaseDeliveryFee(Number(data.settings.baseDeliveryFee));
          }
          if (data.settings.freeDeliveryThreshold !== undefined) {
            setFreeDeliveryThreshold(Number(data.settings.freeDeliveryThreshold));
          }
        }
      })
      .catch(() => {});

    if (couponFromUrl) {
      fetch(`/api/coupons?code=${encodeURIComponent(couponFromUrl)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data?.coupon) setAppliedCoupon(data.coupon);
        })
        .catch(() => {});
    }
  }, [couponFromUrl]);

  let discountAmount = 0;
  if (appliedCoupon && subtotal >= appliedCoupon.minOrderAmount) {
    if (appliedCoupon.discountType === "PERCENTAGE") {
      discountAmount = (subtotal * appliedCoupon.discountValue) / 100;
      if (appliedCoupon.maxDiscount && discountAmount > appliedCoupon.maxDiscount) {
        discountAmount = appliedCoupon.maxDiscount;
      }
    } else {
      discountAmount = appliedCoupon.discountValue;
    }
  }

  const computedDeliveryFee =
    deliveryType === "STORE_PICKUP"
      ? 0
      : freeDeliveryThreshold > 0 && subtotal >= freeDeliveryThreshold
      ? 0
      : baseDeliveryFee;
  const computedTotalDue = Math.max(0, subtotal - discountAmount + computedDeliveryFee);

  // Payment & Order state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentOrder, setPaymentOrder] = useState<any>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // Restore checkout draft from sessionStorage on mount so distractions (calls, app switch, back navigation) keep state
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(CHECKOUT_DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw);
        if (draft && typeof draft === "object") {
          restoredDraftRef.current = true;
          if (draft.deliveryType === "DELIVERY" || draft.deliveryType === "STORE_PICKUP") {
            setDeliveryType(draft.deliveryType);
          }
          if (typeof draft.customerName === "string") setCustomerName(draft.customerName);
          if (typeof draft.customerPhone === "string") setCustomerPhone(draft.customerPhone);
          if (typeof draft.customerEmail === "string") setCustomerEmail(draft.customerEmail);
          if (typeof draft.doorNo === "string") setDoorNo(draft.doorNo);
          if (typeof draft.street === "string") setStreet(draft.street);
          if (typeof draft.area === "string") setArea(draft.area);
          if (typeof draft.city === "string") setCity(draft.city);
          if (typeof draft.district === "string") setDistrict(draft.district);
          if (typeof draft.pincode === "string") setPincode(draft.pincode);
          if (typeof draft.latitude === "number" || draft.latitude === null) setLatitude(draft.latitude);
          if (typeof draft.longitude === "number" || draft.longitude === null) setLongitude(draft.longitude);
          if (typeof draft.hasGps === "boolean") setHasGps(draft.hasGps);
          if (typeof draft.notes === "string") setNotes(draft.notes);
          if (draft.distanceInfo !== undefined) setDistanceInfo(draft.distanceInfo);
          if (typeof draft.addressSavedMsg === "string" || draft.addressSavedMsg === null) {
            setAddressSavedMsg(draft.addressSavedMsg);
          }
          if (draft.confirmedOrder !== undefined) setConfirmedOrder(draft.confirmedOrder);
        }
      }
    } catch {
      // ignore storage errors
    } finally {
      setDraftHydrated(true);
    }
  }, []);

  // Persist checkout draft continuously into sessionStorage (cleared only on payment completion or tab/device close)
  useEffect(() => {
    if (!draftHydrated) return;
    try {
      sessionStorage.setItem(
        CHECKOUT_DRAFT_KEY,
        JSON.stringify({
          deliveryType,
          customerName,
          customerPhone,
          customerEmail,
          doorNo,
          street,
          area,
          city,
          district,
          pincode,
          latitude,
          longitude,
          hasGps,
          notes,
          distanceInfo,
          addressSavedMsg,
          confirmedOrder,
        })
      );
    } catch {
      // ignore quota / storage errors
    }
  }, [
    draftHydrated,
    deliveryType,
    customerName,
    customerPhone,
    customerEmail,
    doorNo,
    street,
    area,
    city,
    district,
    pincode,
    latitude,
    longitude,
    hasGps,
    notes,
    distanceInfo,
    addressSavedMsg,
    confirmedOrder,
  ]);

  // Handle GPS location capture
  const handleGetLocation = () => {
    if (!navigator.geolocation) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLatitude(lat);
        setLongitude(lng);
        setHasGps(true);
        setIsLocating(false);
        await checkDeliveryDistance({
          lat,
          lng,
          hasGps: true,
          doorNo,
          street,
          area,
          city,
          pincode,
        });
      },
      () => {
        setIsLocating(false);
        setHasGps(false);
        alert("GPS location unavailable. Distance will be calculated directly from your address and pincode.");
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const checkDeliveryDistance = async (opts: {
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
      setDistanceInfo(data);
      if (data.customerLatitude && data.customerLongitude) {
        setLatitude(data.customerLatitude);
        setLongitude(data.customerLongitude);
      }
      return data;
    } catch {
      return null;
    } finally {
      setValidatingDistance(false);
    }
  };

  const handleVerifyAndSaveAddress = async () => {
    if (!doorNo.trim() || !area.trim() || !city.trim() || !pincode.trim()) {
      setError("Please enter Door No, Area, City, and 6-digit Pincode first.");
      return;
    }
    setError(null);
    setAddressSavedMsg(null);
    setValidatingDistance(true);
    try {
      const res = await fetch("/api/auth/customer/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doorNo: doorNo.trim(),
          street: street.trim(),
          area: area.trim(),
          city: city.trim(),
          district: district.trim() || city.trim(),
          pincode: pincode.trim(),
          latitude,
          longitude,
          hasGps,
        }),
      });
      const data = await res.json();
      if (data.distance) {
        setDistanceInfo(data.distance);
        if (data.distance.customerLatitude && data.distance.customerLongitude) {
          setLatitude(data.distance.customerLatitude);
          setLongitude(data.distance.customerLongitude);
        }
      }
      if (!res.ok) {
        throw new Error(data.error || "Could not verify delivery address.");
      }
      if (data.allowed && data.address) {
        setAddressSavedMsg("Address verified & saved to your account ✓");
        setCustomer((prev: any) => {
          if (!prev) return prev;
          const existing = prev.addresses || [];
          const alreadyThere = existing.some((a: any) => a.id === data.address.id);
          return {
            ...prev,
            addresses: alreadyThere ? existing : [data.address, ...existing],
          };
        });
      }
    } catch (err: any) {
      setError(err.message || "Failed to verify delivery distance.");
    } finally {
      setValidatingDistance(false);
    }
  };

  const handleProceedToPayment = async () => {
    if (!customerName || !customerPhone) {
      setError("Please fill in your name and 10-digit mobile number.");
      return;
    }
    if (customerPhone.replace(/\D/g, "").length < 10) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }

    if (deliveryType === "DELIVERY") {
      if (!doorNo.trim() || !area.trim() || !city.trim() || !pincode.trim()) {
        setError("Please enter your delivery Door No, Area, City, and Pincode.");
        return;
      }
      if (!distanceInfo) {
        setError("Please click 'Verify Distance & Save Address' to check delivery eligibility first.");
        return;
      }
      if (!distanceInfo.allowed) {
        setError(
          `Home delivery is available only within ${distanceInfo.maxRadiusKm} KM of Mustafa Mobile. Please switch to In-Store Pickup.`
        );
        return;
      }
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const payload = {
        customerName,
        customerPhone,
        customerEmail,
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        deliveryType,
        doorNo: deliveryType === "DELIVERY" ? doorNo : "Shop Pickup Counter",
        street,
        area: deliveryType === "DELIVERY" ? area : "Tiruchirappalli",
        city,
        district,
        state: "Tamil Nadu",
        pincode,
        latitude,
        longitude,
        couponCode: couponFromUrl || undefined,
        notes,
      };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || "Failed to process order.");
      }

      setConfirmedOrder(data.order);
      setPaymentOrder(data.paymentOrder);
      setIsPaymentModalOpen(true);
    } catch (err: any) {
      setError(err.message || "Failed to place order.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePaymentSuccess = (result: { paymentId: string; transactionId: string }) => {
    setIsPaymentModalOpen(false);
    setConfirmedOrder((prev: any) => ({
      ...prev,
      status: "VERIFICATION_PENDING",
      transactionId: result.transactionId,
    }));
    try {
      sessionStorage.removeItem(CHECKOUT_DRAFT_KEY);
    } catch {
      // ignore storage errors
    }
    clearCart();
  };

  if (authLoading && !confirmedOrder) {
    return (
      <div className="py-24 flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-sm text-slate-600" role="status">Preparing checkout...</p>
      </div>
    );
  }

  if (!authCustomer && !confirmedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
        <PageHeader title="Sign in to check out">
          Sign in with your mobile number to place your order and track delivery.
        </PageHeader>
        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => openLoginModal("Sign in to complete your order checkout.")}
            className="btn-primary"
          >
            Sign In / Register
          </button>
          <Link href="/shop" className="btn-secondary">
            Back to shop
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0 && !confirmedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
        <PageHeader title="Your cart is empty">Add accessories or smartphones to proceed with checkout.</PageHeader>
        <Link href="/shop" className="btn-primary mt-8">
          Return to shop
        </Link>
      </div>
    );
  }

  // ORDER PAYMENT RECEIVED -> AWAITING ADMIN CALL CONFIRMATION RECEIPT SCREEN
  if (confirmedOrder && confirmedOrder.status === "VERIFICATION_PENDING") {
    return (
      <div className="step-in max-w-2xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-8">
        <div>
          <p className="flex items-center gap-2 text-base font-semibold text-amber-800">
            <CheckCircle2 className="w-5 h-5" />
            Payment verification pending
          </p>
          <h1 className="mt-3 text-4xl sm:text-5xl font-extrabold text-navy-900 tabular break-all">
            #{confirmedOrder.orderNumber}
          </h1>
          <p className="mt-4 text-base text-navy-700 leading-relaxed">
            We received your UTR for <strong>{formatINR(confirmedOrder.totalAmount)}</strong>. The shop will check its
            bank and then call <strong>+91 {customerPhone}</strong> to confirm delivery.
          </p>
          <p className="mt-2 text-sm text-slate-600 tabular break-all">UTR: {confirmedOrder.transactionId}</p>
        </div>

        <dl className="ruled divide-y divide-slate-200 text-base tabular">
          {(
            [
              ["Delivery method", deliveryType === "DELIVERY" ? "20 KM doorstep delivery" : "In-store pickup"],
              ["Customer name", customerName],
              ["Phone number", `+91 ${customerPhone}`],
              ["Subtotal", formatINR(confirmedOrder.subtotal)],
              ...(confirmedOrder.discount > 0 ? [["Coupon discount", `-${formatINR(confirmedOrder.discount)}`]] : []),
              ["Delivery charge", confirmedOrder.deliveryFee > 0 ? formatINR(confirmedOrder.deliveryFee) : "FREE"],
            ] as string[][]
          ).map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-3">
              <dt className="text-slate-600">{label}</dt>
              <dd className="font-semibold text-navy-900 text-right break-words min-w-0">{value}</dd>
            </div>
          ))}
          <div className="flex justify-between items-baseline gap-4 py-4">
            <dt className="font-semibold text-navy-900">Total amount paid</dt>
            <dd className="text-3xl font-extrabold text-navy-900">{formatINR(confirmedOrder.totalAmount)}</dd>
          </div>
        </dl>

        <div className="flex flex-col sm:flex-row gap-3">
          <Link href={`/track?orderNumber=${confirmedOrder.orderNumber}&phone=${customerPhone}`} className="btn-primary">
            Track order live
          </Link>
          <button type="button" onClick={() => window.print()} className="btn-secondary">
            <Printer className="w-4 h-4" />
            Print receipt
          </button>
          <Link href="/" className="inline-flex min-h-12 items-center justify-center px-4 text-sm font-semibold text-primary-700 hover:underline">
            Return home
          </Link>
        </div>
      </div>
    );
  }

  const fulfilment = [
    {
      id: "DELIVERY" as const,
      icon: Truck,
      title: "Doorstep home delivery",
      desc: "Within 20 KM of Mustafa Mobile shop.",
    },
    {
      id: "STORE_PICKUP" as const,
      icon: Building2,
      title: "In-store pickup (free)",
      desc: "Collect in person from shop in Tiruchirappalli.",
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <PageHeader title="Checkout" />

      {error && (
        <div role="alert" className="step-in sticky top-20 z-30 shadow-md p-4 bg-red-50 border-l-4 border-red-600 text-red-800 text-sm flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left form */}
        <div className="lg:col-span-7 space-y-10 min-w-0">
          {/* Account status */}
          {customer ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-y border-slate-200 py-3">
              <div className="min-w-0">
                <p className="font-semibold text-navy-900 break-words">
                  Signed in as {customer.name} ({customer.phone})
                </p>
                <p className="text-sm text-slate-600">
                  Your orders and tracking records will be saved to your Mustafa Mobile account.
                </p>
              </div>
              <Link href="/account" className="inline-flex min-h-11 items-center shrink-0 text-sm font-semibold text-primary-700 hover:underline">
                View account
              </Link>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-y border-slate-200 py-3">
              <div>
                <p className="font-semibold text-navy-900">Have a Mustafa Mobile account?</p>
                <p className="text-sm text-slate-600">
                  Sign in with your mobile number to auto-fill your saved address and speed up checkout.
                </p>
              </div>
              <Link href="/account" className="inline-flex min-h-11 items-center shrink-0 text-sm font-semibold text-primary-700 hover:underline">
                Sign In / Register
              </Link>
            </div>
          )}

          {/* 1. Customer information */}
          <section className="ruled space-y-4">
            <h2 className="section-title">1. Your details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="co-name" className="field-label">Full name *</label>
                <input
                  id="co-name"
                  type="text"
                  required
                  autoComplete="name"
                  placeholder="e.g. Ankit Sharma"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="co-phone" className="field-label">Mobile phone (10 digits) *</label>
                <input
                  id="co-phone"
                  type="tel"
                  maxLength={10}
                  required
                  autoComplete="tel-national"
                  placeholder="e.g. 9826012345"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="field"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="co-email" className="field-label">Email address (optional)</label>
                <input
                  id="co-email"
                  type="email"
                  autoComplete="email"
                  placeholder="e.g. ankit@example.com"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="field"
                />
              </div>
            </div>
          </section>

          {/* 2. Fulfilment (20 KM check) */}
          <section className="ruled space-y-5">
            <h2 className="section-title">2. Delivery or pickup</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {fulfilment.map((f) => {
                const Icon = f.icon;
                const active = deliveryType === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setDeliveryType(f.id)}
                    aria-pressed={active}
                    className={`p-4 rounded-2xl border-2 text-left flex items-start gap-3 transition-colors ${
                      active ? "border-primary bg-primary-50" : "border-slate-200 hover:border-slate-400 bg-white"
                    }`}
                  >
                    <Icon className={`w-6 h-6 shrink-0 ${active ? "text-primary" : "text-slate-500"}`} />
                    <span>
                      <span className="block font-semibold text-navy-900">{f.title}</span>
                      <span className="block text-sm text-slate-600">{f.desc}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {deliveryType === "DELIVERY" && (
              <div className="step-in space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-sm text-navy-700">Auto-detect GPS for driving distance calculation</p>
                  <button type="button" onClick={handleGetLocation} disabled={isLocating} className="btn-secondary shrink-0">
                    <Navigation className="w-4 h-4" />
                    {isLocating ? "Locating..." : "Use GPS"}
                  </button>
                </div>

                {/* 20 KM distance result */}
                {distanceInfo && (
                  <div role="status" className="step-in">
                    {distanceInfo.allowed ? (
                      <p className="p-4 bg-emerald-50 border-l-4 border-emerald-600 text-sm text-emerald-800 flex items-start gap-2">
                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                        <span>
                          Eligible for doorstep delivery ({distanceInfo.distanceKm} KM from Mustafa Mobiles,
                          Tiruchirappalli).
                        </span>
                      </p>
                    ) : (
                      <div className="p-4 bg-red-50 border-l-4 border-red-600 text-sm text-red-900 space-y-3">
                        <p className="flex items-start gap-2 font-bold">
                          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                          <span>Distance limit exceeded ({distanceInfo.distanceKm} KM)</span>
                        </p>
                        <p className="leading-relaxed">
                          Home delivery is available only within 20 KM of Mustafa Mobile. Please switch to In-Store
                          Pickup to purchase.
                        </p>
                        <button
                          type="button"
                          onClick={() => setDeliveryType("STORE_PICKUP")}
                          className="btn-secondary"
                        >
                          Switch to In-Store Pickup
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Saved addresses */}
                {customer?.addresses && customer.addresses.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-navy-900">Your saved addresses</span>
                      <button
                        type="button"
                        onClick={() => {
                          setDoorNo("");
                          setStreet("");
                          setArea("");
                          setCity("");
                          setDistrict("");
                          setPincode("");
                          setLatitude(null);
                          setLongitude(null);
                          setHasGps(false);
                          setDistanceInfo(null);
                          setAddressSavedMsg(null);
                        }}
                        className="min-h-11 text-sm font-semibold text-primary-700 hover:underline"
                      >
                        Use new address
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {customer.addresses.map((addr: any) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => {
                            setDoorNo(addr.doorNo || "");
                            setStreet(addr.street || "");
                            setArea(addr.area || "");
                            setCity(addr.city || "");
                            setDistrict(addr.district || "");
                            setPincode(addr.pincode || "");
                            setLatitude(addr.latitude || null);
                            setLongitude(addr.longitude || null);
                            setHasGps(Boolean(addr.latitude && addr.longitude));
                            setAddressSavedMsg(null);
                            checkDeliveryDistance({
                              lat: addr.latitude,
                              lng: addr.longitude,
                              hasGps: Boolean(addr.latitude && addr.longitude),
                              doorNo: addr.doorNo,
                              street: addr.street,
                              area: addr.area,
                              city: addr.city,
                              pincode: addr.pincode,
                            });
                          }}
                          className="min-h-11 px-4 rounded-full border border-slate-300 bg-white hover:border-primary text-sm font-semibold text-navy-900 flex items-center gap-2 transition-colors"
                        >
                          <MapPin className="w-4 h-4 text-primary" />
                          <span>{addr.label || "Saved"} ({addr.area || addr.city})</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="co-door" className="field-label">Door / flat no *</label>
                    <input
                      id="co-door"
                      type="text"
                      required
                      placeholder="e.g. 104, Sunrise Heights"
                      value={doorNo}
                      onChange={(e) => {
                        setDoorNo(e.target.value);
                        setAddressSavedMsg(null);
                      }}
                      className="field"
                    />
                  </div>
                  <div>
                    <label htmlFor="co-area" className="field-label">Area / locality *</label>
                    <input
                      id="co-area"
                      type="text"
                      required
                      placeholder="e.g. Cantonment, Thillai Nagar"
                      value={area}
                      onChange={(e) => {
                        setArea(e.target.value);
                        setDistanceInfo(null);
                        setAddressSavedMsg(null);
                      }}
                      className="field"
                    />
                  </div>
                  <div>
                    <label htmlFor="co-city" className="field-label">City *</label>
                    <input
                      id="co-city"
                      type="text"
                      required
                      placeholder="e.g. Tiruchirappalli"
                      value={city}
                      onChange={(e) => {
                        setCity(e.target.value);
                        setDistanceInfo(null);
                        setAddressSavedMsg(null);
                      }}
                      className="field"
                    />
                  </div>
                  <div>
                    <label htmlFor="co-pincode" className="field-label">Pincode *</label>
                    <input
                      id="co-pincode"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      placeholder="e.g. 620020"
                      value={pincode}
                      onChange={(e) => {
                        setPincode(e.target.value.replace(/\D/g, "").slice(0, 6));
                        setDistanceInfo(null);
                        setAddressSavedMsg(null);
                      }}
                      className="field"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <button
                    type="button"
                    onClick={handleVerifyAndSaveAddress}
                    disabled={validatingDistance}
                    className="btn-secondary"
                  >
                    {validatingDistance ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Checking shop distance...</span>
                      </>
                    ) : (
                      <>
                        <MapPin className="w-4 h-4" />
                        <span>Check Distance &amp; Save Address</span>
                      </>
                    )}
                  </button>
                  {addressSavedMsg && (
                    <span role="status" className="text-sm font-semibold text-emerald-700">
                      {addressSavedMsg}
                    </span>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right summary */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 ruled space-y-4 min-w-0">
          <h2 className="section-title">Order summary</h2>
          <ul className="max-h-60 overflow-y-auto divide-y divide-slate-200">
            {items.map((it) => (
              <li key={it.productId} className="py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-navy-900 line-clamp-2">{it.name}</p>
                  <p className="text-sm text-slate-600 tabular">
                    Qty: {it.quantity} × {formatINR(it.price)}
                  </p>
                </div>
                <span className="font-semibold text-navy-900 tabular shrink-0">
                  {formatINR(it.price * it.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="border-t border-slate-200 pt-4 space-y-3 text-navy-700 tabular">
            <div className="flex justify-between gap-3">
              <dt>Subtotal</dt>
              <dd className="font-semibold text-navy-900">{formatINR(subtotal)}</dd>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between gap-3 text-emerald-700 font-semibold">
                <dt>Coupon ({appliedCoupon?.code})</dt>
                <dd>-{formatINR(discountAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <dt>Delivery charge</dt>
              <dd className="font-semibold text-navy-900">
                {computedDeliveryFee === 0 ? "FREE" : formatINR(computedDeliveryFee)}
              </dd>
            </div>
          </dl>

          <div className="border-t-2 border-navy-900 pt-4 flex justify-between items-baseline gap-3">
            <span className="font-semibold text-navy-900">Total due</span>
            <span className="text-4xl font-extrabold text-navy-900 tabular">{formatINR(computedTotalDue)}</span>
          </div>

          <button
            type="button"
            onClick={handleProceedToPayment}
            disabled={isSubmitting || (deliveryType === "DELIVERY" && (!distanceInfo || !distanceInfo.allowed))}
            className="btn-primary w-full !min-h-14 !text-base"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <CreditCard className="w-5 h-5" />
                <span>Pay Now with UPI / Card</span>
              </>
            )}
          </button>
          {deliveryType === "DELIVERY" && !distanceInfo && (
            <p className="text-sm text-amber-800">
              Enter your address and click &ldquo;Check Distance &amp; Save Address&rdquo; to continue to payment.
            </p>
          )}
        </div>
      </div>

      {/* Embedded payment modal */}
      {isPaymentModalOpen && paymentOrder && (
        <PaymentModal
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
          orderData={{
            amount: paymentOrder.amount,
            paymentType: "PRODUCT_ORDER",
            gatewayOrderId: paymentOrder.gatewayOrderId,
            orderNumber: confirmedOrder?.orderNumber,
            title: "Product Purchase Payment",
            customerPhone: customerPhone,
            customerName: customerName,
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
