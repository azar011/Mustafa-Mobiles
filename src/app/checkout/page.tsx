"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useCart } from "@/context/CartContext";
import { formatINR } from "@/lib/utils";
import { PaymentModal } from "@/components/PaymentModal";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShoppingBag,
  MapPin,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Navigation,
  ShieldCheck,
  Truck,
  Building2,
  Printer,
  ExternalLink,
  User,
} from "lucide-react";

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#155EEF] mx-auto" />
          <p className="text-xs text-slate-500 mt-2">Loading Checkout...</p>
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
      status: "PAYMENT_COMPLETED",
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
      <div className="py-24 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#155EEF] mx-auto" />
        <p className="text-xs text-slate-500 mt-2">Preparing Checkout...</p>
      </div>
    );
  }

  if (!authCustomer && !confirmedOrder) {
    return (
      <div className="max-w-md mx-auto py-16 px-4 text-center space-y-5">
        <div className="w-16 h-16 rounded-3xl bg-[#eff4ff] text-[#155EEF] flex items-center justify-center mx-auto">
          <User className="w-8 h-8" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-xl font-black text-slate-900">Sign In to Checkout</h2>
          <p className="text-xs text-slate-500">
            Please sign in with your mobile number to place your order and track delivery.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
          <button
            type="button"
            onClick={() => openLoginModal("Sign in to complete your order checkout.")}
            className="px-6 py-3 bg-[#155EEF] hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
          >
            Sign In / Register
          </button>
          <Link
            href="/shop"
            className="px-6 py-3 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition-colors"
          >
            Back to Shop
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0 && !confirmedOrder) {
    return (
      <div className="max-w-md mx-auto py-24 px-4 text-center space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
          <ShoppingBag className="w-8 h-8 stroke-[1.5]" />
        </div>
        <h2 className="text-xl font-black text-slate-900">Your cart is empty</h2>
        <p className="text-xs text-slate-500">Add accessories or smartphones to proceed with checkout.</p>
        <Link
          href="/shop"
          className="inline-block px-6 py-3 bg-[#155EEF] hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  // ORDER PAYMENT RECEIVED -> AWAITING ADMIN CALL CONFIRMATION RECEIPT SCREEN
  if (confirmedOrder && confirmedOrder.status === "PAYMENT_COMPLETED") {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 space-y-6">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <span className="inline-block px-3.5 py-1 rounded-full bg-amber-50 text-amber-800 font-bold text-xs uppercase tracking-wider border border-amber-200">
              Payment Verified • Awaiting Admin Call
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
              #{confirmedOrder.orderNumber}
            </h1>
            <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
              Your payment of <strong>{formatINR(confirmedOrder.totalAmount)}</strong> is verified. Our admin will call <strong>+91 {customerPhone}</strong> to confirm delivery before placing your order. You can also cancel anytime before dispatch for a refund.
            </p>
            <p className="text-[11px] text-slate-400 font-mono">
              Transaction ID: {confirmedOrder.transactionId || "Verified via UPI"}
            </p>
          </div>

          <div className="border border-slate-200 rounded-2xl p-5 bg-slate-50/60 text-left text-xs space-y-3">
            <div className="flex justify-between border-b border-slate-200 pb-2 font-bold text-slate-800">
              <span>Delivery Method</span>
              <span>{deliveryType === "DELIVERY" ? "20 KM Doorstep Delivery" : "In-Store Pickup"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Customer Name</span>
              <span className="font-bold text-slate-900">{customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Phone Number</span>
              <span className="font-bold text-slate-900">+91 {customerPhone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal</span>
              <span className="font-bold text-slate-900">{formatINR(confirmedOrder.subtotal)}</span>
            </div>
            {confirmedOrder.discount > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Coupon Discount</span>
                <span>-{formatINR(confirmedOrder.discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">Delivery Charge</span>
              <span className="font-bold text-slate-900">
                {confirmedOrder.deliveryFee > 0 ? formatINR(confirmedOrder.deliveryFee) : "FREE"}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-900 text-sm">
              <span>Total Amount Paid</span>
              <span>{formatINR(confirmedOrder.totalAmount)}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href={`/track?orderNumber=${confirmedOrder.orderNumber}&phone=${customerPhone}`}
              className="px-6 py-3 rounded-xl bg-[#155EEF] hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors"
            >
              Track Order Live
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-6 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print Receipt
            </button>
            <Link
              href="/"
              className="px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Checkout</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Complete your product order with instant UPI & card settlement.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Form */}
        <div className="lg:col-span-8 space-y-6">
          {/* Account Status / Fast Sign-In Banner */}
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
                    Your orders and tracking records will be saved to your Mustafa Mobile account.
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
                    Sign in with Google or Phone to auto-fill your saved address and speed up checkout.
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

          {/* 1. Customer Information */}
          <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-900 text-base">1. Customer Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ankit Sharma"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#155EEF] shadow-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Phone (10 Digits) *</label>
                <input
                  type="tel"
                  maxLength={10}
                  required
                  placeholder="e.g. 9826012345"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#155EEF] shadow-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Email Address (Optional)</label>
                <input
                  type="email"
                  placeholder="e.g. ankit@example.com"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#155EEF] shadow-xs"
                />
              </div>
            </div>
          </div>

          {/* 2. Delivery Method (20 KM Check) */}
          <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-xs space-y-5">
            <h3 className="font-bold text-slate-900 text-base">2. Fulfillment Method</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDeliveryType("DELIVERY")}
                className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                  deliveryType === "DELIVERY"
                    ? "border-[#155EEF] bg-blue-50/50 ring-2 ring-[#155EEF]/20"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                <Truck className="w-5 h-5 text-[#155EEF] shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-sm text-slate-900">Doorstep Home Delivery</h4>
                  <p className="text-xs text-slate-500">Within 20 KM of Mustafa Mobile shop.</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setDeliveryType("STORE_PICKUP")}
                className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                  deliveryType === "STORE_PICKUP"
                    ? "border-[#155EEF] bg-blue-50/50 ring-2 ring-[#155EEF]/20"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                <Building2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-sm text-slate-900">In-Store Pickup (Free)</h4>
                  <p className="text-xs text-slate-500">Collect in person from shop in Tiruchirappalli.</p>
                </div>
              </button>
            </div>

            {deliveryType === "DELIVERY" && (
              <div className="space-y-4 pt-2">
                <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-2xl p-3.5 text-xs text-blue-900">
                  <div className="flex items-center gap-2">
                    <Navigation className="w-4 h-4 text-[#155EEF] animate-pulse" />
                    <span>Auto-detect GPS for driving distance calculation</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleGetLocation}
                    disabled={isLocating}
                    className="px-3 py-1.5 bg-white border border-blue-200 rounded-lg text-[#155EEF] font-bold hover:bg-blue-50 shadow-xs"
                  >
                    {isLocating ? "Locating..." : "Use GPS"}
                  </button>
                </div>

                {/* 20 KM Distance Validation Banner */}
                {distanceInfo && (
                  <div>
                    {distanceInfo.allowed ? (
                      <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          Eligible for Doorstep Delivery! ({distanceInfo.distanceKm} KM from Mustafa Mobiles, Tiruchirappalli).
                        </span>
                      </div>
                    ) : (
                      <div className="p-4 bg-red-50 border-2 border-red-300 rounded-2xl text-xs text-red-900 space-y-2">
                        <div className="flex items-start gap-2 font-bold">
                          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                          <span>Distance Limit Exceeded ({distanceInfo.distanceKm} KM)</span>
                        </div>
                        <p className="leading-relaxed">
                          Home delivery is available only within 20 KM of Mustafa Mobile. Please switch to In-Store Pickup to purchase.
                        </p>
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => setDeliveryType("STORE_PICKUP")}
                            className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs"
                          >
                            Switch to In-Store Pickup
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Saved Address Quick Selection (Only shown when user has saved addresses) */}
                {customer?.addresses && customer.addresses.length > 0 && (
                  <div className="space-y-2 p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-700">
                        Your Saved Addresses:
                      </span>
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
                        className="text-[11px] font-bold text-[#155EEF] hover:underline"
                      >
                        + Use New Address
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
                          className="px-3 py-1.5 rounded-xl border border-blue-200 bg-white hover:bg-blue-50 text-xs font-bold text-[#155EEF] flex items-center gap-1.5 shadow-xs transition-colors"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          <span>{addr.label || "Saved"} ({addr.area || addr.city})</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Door / Flat No *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 104, Sunrise Heights"
                      value={doorNo}
                      onChange={(e) => {
                        setDoorNo(e.target.value);
                        setAddressSavedMsg(null);
                      }}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#155EEF] shadow-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Area / Locality *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Cantonment, Thillai Nagar"
                      value={area}
                      onChange={(e) => {
                        setArea(e.target.value);
                        setDistanceInfo(null);
                        setAddressSavedMsg(null);
                      }}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#155EEF] shadow-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">City *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Tiruchirappalli"
                      value={city}
                      onChange={(e) => {
                        setCity(e.target.value);
                        setDistanceInfo(null);
                        setAddressSavedMsg(null);
                      }}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#155EEF] shadow-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Pincode *</label>
                    <input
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
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#155EEF] shadow-xs"
                    />
                  </div>
                </div>

                {/* Verify Distance & Save Address CTA */}
                <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={handleVerifyAndSaveAddress}
                    disabled={validatingDistance}
                    className="px-5 py-2.5 rounded-xl bg-[#101828] hover:bg-[#155EEF] text-white font-bold text-xs shadow-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {validatingDistance ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Checking Shop Distance...</span>
                      </>
                    ) : (
                      <>
                        <MapPin className="w-3.5 h-3.5" />
                        <span>Check Distance &amp; Save Address</span>
                      </>
                    )}
                  </button>
                  {addressSavedMsg && (
                    <span className="text-xs font-bold text-emerald-700">
                      {addressSavedMsg}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Summary */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Order Summary</h3>
            <div className="space-y-3 max-h-60 overflow-y-auto divide-y divide-slate-100 pr-1">
              {items.map((it) => (
                <div key={it.productId} className="pt-2 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-slate-900 line-clamp-1">{it.name}</p>
                    <p className="text-slate-400">Qty: {it.quantity} × {formatINR(it.price)}</p>
                  </div>
                  <span className="font-bold text-slate-900">
                    {formatINR(it.price * it.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 pt-4 space-y-2 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-bold text-slate-900">{formatINR(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span>-{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Delivery Charge</span>
                <span className="font-bold text-slate-900">
                  {computedDeliveryFee === 0 ? "FREE" : formatINR(computedDeliveryFee)}
                </span>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 flex justify-between items-baseline">
              <span className="font-bold text-slate-900 text-sm">Total Due</span>
              <span className="font-black text-2xl text-slate-900">
                {formatINR(computedTotalDue)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleProceedToPayment}
              disabled={isSubmitting || (deliveryType === "DELIVERY" && (!distanceInfo || !distanceInfo.allowed))}
              className="w-full py-3.5 rounded-xl bg-[#155EEF] hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4 text-amber-300" />
                  <span>Pay Now with UPI / Card</span>
                </>
              )}
            </button>
            {deliveryType === "DELIVERY" && !distanceInfo && (
              <p className="text-[11px] text-center text-amber-700 font-medium">
                Enter your address and click &ldquo;Check Distance &amp; Save Address&rdquo; to continue to payment.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Embedded Payment Modal */}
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
