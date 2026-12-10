"use client";

import React, { useEffect, useState } from "react";
import { useCart } from "@/context/CartContext";
import { formatINR } from "@/lib/utils";
import Link from "next/link";
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  Tag,
  ShieldCheck,
  Truck,
  AlertCircle,
  LogIn,
  Loader2,
  CheckCircle2,
} from "lucide-react";

export default function CartPage() {
  const {
    items,
    customer,
    authLoading,
    openLoginModal,
    updateQuantity,
    removeFromCart,
    clearCart,
    subtotal,
    totalItems,
  } = useCart();
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [baseDeliveryFee, setBaseDeliveryFee] = useState(40);
  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState(999);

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
  }, []);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setValidatingCoupon(true);
    setCouponError(null);
    try {
      const res = await fetch(`/api/coupons?code=${encodeURIComponent(couponCode.trim())}`);
      const data = await res.json();
      if (!res.ok || !data.coupon) {
        throw new Error(data.error || "Invalid coupon code");
      }
      if (subtotal < data.coupon.minOrderAmount) {
        throw new Error(`Minimum order of ${formatINR(data.coupon.minOrderAmount)} required for this coupon.`);
      }
      setAppliedCoupon(data.coupon);
    } catch (e: any) {
      setCouponError(e.message || "Failed to apply coupon");
      setAppliedCoupon(null);
    } finally {
      setValidatingCoupon(false);
    }
  };

  let discountAmount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discountType === "PERCENTAGE") {
      discountAmount = (subtotal * appliedCoupon.discountValue) / 100;
      if (appliedCoupon.maxDiscount && discountAmount > appliedCoupon.maxDiscount) {
        discountAmount = appliedCoupon.maxDiscount;
      }
    } else {
      discountAmount = appliedCoupon.discountValue;
    }
  }

  const hasFreeThreshold = freeDeliveryThreshold > 0;
  const estimatedDelivery =
    hasFreeThreshold && subtotal >= freeDeliveryThreshold ? 0 : baseDeliveryFee;
  const estimatedTotal = Math.max(0, subtotal - discountAmount + estimatedDelivery);
  const freeDeliveryRemaining = hasFreeThreshold
    ? Math.max(0, freeDeliveryThreshold - subtotal)
    : 0;
  const freeDeliveryProgress = hasFreeThreshold
    ? Math.min(100, Math.round((subtotal / freeDeliveryThreshold) * 100))
    : 0;

  if (authLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#155EEF] mx-auto" />
        <p className="text-xs text-slate-500 font-medium">Checking your shopping cart...</p>
      </div>
    );
  }

  // Real E-Com Login Gate: Never display cart items without login
  if (!customer) {
    return (
      <div className="max-w-lg mx-auto px-4 py-14 sm:py-20">
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-10 text-center space-y-6">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-[#eff4ff] text-[#155EEF] flex items-center justify-center mx-auto">
            <ShoppingBag className="w-8 h-8 sm:w-10 sm:h-10" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-black text-[#101828]">
              Missing Cart items?
            </h1>
            <p className="text-xs sm:text-sm text-[#667085] leading-relaxed">
              Sign in with your mobile number to view your saved cart items, apply discount coupons, and enjoy fast checkout.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              onClick={() =>
                openLoginModal("Sign in with your mobile number to view your cart items.")
              }
              className="flex-1 py-3.5 px-6 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-sm shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In to View Cart</span>
            </button>
            <Link
              href="/shop"
              className="py-3.5 px-6 rounded-xl border border-slate-200 hover:bg-slate-50 text-[#344054] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <span>Browse Shop</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 sm:py-20 text-center space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
          <ShoppingBag className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-black text-slate-900">Your Shopping Cart is Empty</h1>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">
            Discover our wide range of authentic smartphones, fast GaN chargers, and high-performance mobile accessories.
          </p>
        </div>
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-sm shadow-md transition-all active:scale-95"
        >
          <span>Explore Products</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 pb-28 lg:pb-10 space-y-5 sm:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Shopping Cart ({totalItems})
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Signed in as <strong className="text-slate-800">{customer.name}</strong> (+91 {customer.phone})
          </p>
        </div>
      </div>

      {/* Free Delivery Progress Bar (when threshold > 0) */}
      {hasFreeThreshold && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            {freeDeliveryRemaining === 0 ? (
              <span className="font-bold text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Unlocked! You qualify for FREE Doorstep Delivery (within 20 KM)</span>
              </span>
            ) : (
              <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-[#155EEF] shrink-0" />
                <span>
                  Add <strong className="text-[#155EEF]">{formatINR(freeDeliveryRemaining)}</strong> more for{" "}
                  <strong>FREE Delivery</strong>
                </span>
              </span>
            )}
            <span className="font-mono font-bold text-[11px] text-slate-500 shrink-0">
              {freeDeliveryProgress}%
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                freeDeliveryRemaining === 0 ? "bg-emerald-500" : "bg-[#155EEF]"
              }`}
              style={{ width: `${freeDeliveryProgress}%` }}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Cart items list: Compact horizontal e-com layout on mobile */}
        <div className="lg:col-span-8 space-y-3 sm:space-y-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 overflow-hidden shadow-xs divide-y divide-slate-100">
            {items.map((item) => (
              <div key={item.productId} className="p-3.5 sm:p-5 flex items-start gap-3.5 sm:gap-5">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-slate-50 border border-slate-200 p-2 shrink-0 flex items-center justify-center">
                  <img
                    src={
                      item.image ||
                      "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&auto=format&fit=crop&q=80"
                    }
                    alt={item.name}
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 text-xs sm:text-sm line-clamp-2 leading-snug">
                        {item.name}
                      </h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">SKU: {item.sku}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className="text-sm sm:text-base font-black text-slate-900">
                        {formatINR(item.price * item.quantity)}
                      </span>
                      {item.originalPrice && item.originalPrice > item.price && (
                        <span className="text-[11px] text-slate-400 line-through">
                          {formatINR(item.originalPrice * item.quantity)}
                        </span>
                      )}
                    </div>

                    {/* Quantity Stepper */}
                    <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        className="p-1.5 sm:p-2 text-slate-600 hover:text-slate-900"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-bold text-slate-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        disabled={item.quantity >= item.maxStock}
                        className="p-1.5 sm:p-2 text-slate-600 hover:text-slate-900 disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center px-1">
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-semibold text-slate-500 hover:text-red-600"
            >
              Clear Cart
            </button>
            <Link href="/shop" className="text-xs font-bold text-[#155EEF] hover:underline flex items-center gap-1">
              <span>Continue Shopping</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Order Summary & Coupon */}
        <div className="lg:col-span-4 space-y-4 sm:space-y-5">
          {/* Coupon box */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs space-y-3">
            <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Tag className="w-4 h-4 text-[#155EEF]" />
              Apply Discount Coupon
            </span>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="WELCOME50, MUSTAFA100"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-300 text-xs uppercase font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-[#155EEF]"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                disabled={validatingCoupon}
                className="px-4 py-2 bg-slate-900 hover:bg-[#155EEF] text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50 shrink-0"
              >
                Apply
              </button>
            </div>

            {couponError && (
              <p className="text-xs text-red-600 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {couponError}
              </p>
            )}

            {appliedCoupon && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center justify-between">
                <span>
                  <strong>{appliedCoupon.code}</strong> applied (-{formatINR(discountAmount)})
                </span>
                <button
                  type="button"
                  onClick={() => setAppliedCoupon(null)}
                  className="text-emerald-700 hover:underline font-bold"
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          {/* Pricing Summary */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Order Summary</h3>
            <div className="space-y-2.5 text-xs border-b border-slate-100 pb-4 text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal ({totalItems} items)</span>
                <span className="font-bold text-slate-900">{formatINR(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Coupon Discount</span>
                  <span>-{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Delivery (Within 20 KM)</span>
                <span className="font-bold text-slate-900">
                  {estimatedDelivery === 0 ? "FREE" : formatINR(estimatedDelivery)}
                </span>
              </div>
            </div>

            <div className="flex justify-between items-baseline pt-1">
              <span className="text-sm font-bold text-slate-900">Total Amount</span>
              <span className="text-2xl font-black text-slate-900">
                {formatINR(estimatedTotal)}
              </span>
            </div>

            <Link
              href={`/checkout${appliedCoupon ? `?coupon=${appliedCoupon.code}` : ""}`}
              className="hidden lg:flex w-full py-4 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-black text-sm shadow-lg shadow-blue-500/25 transition-all text-center items-center justify-center gap-2 active:scale-95"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <div className="pt-1 text-[11px] text-slate-400 space-y-1">
              <p className="flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[#155EEF]" />
                Doorstep delivery within 20 KM or free store pickup.
              </p>
              <p className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Verified online payment via GPay, PhonePe, Cards.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Mobile Bottom Checkout Bar */}
      <div className="lg:hidden fixed bottom-16 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-2.5 flex items-center justify-between gap-3 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Total ({totalItems} {totalItems === 1 ? "item" : "items"})
          </span>
          <span className="text-lg font-black text-slate-900 leading-none">
            {formatINR(estimatedTotal)}
          </span>
        </div>
        <Link
          href={`/checkout${appliedCoupon ? `?coupon=${appliedCoupon.code}` : ""}`}
          className="px-6 py-3 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs shadow-md flex items-center gap-1.5 active:scale-95"
        >
          <span>Checkout</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
