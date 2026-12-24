"use client";

import React, { useEffect, useState } from "react";
import { useCart } from "@/context/CartContext";
import { formatINR } from "@/lib/utils";
import Link from "next/link";
import { Trash2, Plus, Minus, ArrowRight, LogIn, Loader2 } from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import { PageHeader } from "@/components/PageHeader";
import { SafeImg } from "@/components/SafeImg";
import { getProductImage } from "@/lib/images";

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
      <div className="max-w-3xl mx-auto px-4 py-24 flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-sm text-slate-600" role="status">Checking your shopping cart...</p>
      </div>
    );
  }

  // Cart items are never shown without login
  if (!customer) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
        <PageHeader title="Missing cart items?">
          Sign in with your mobile number to view your saved cart items, apply discount coupons, and check out.
        </PageHeader>
        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => openLoginModal("Sign in with your mobile number to view your cart items.")}
            className="btn-primary"
          >
            <LogIn className="w-4 h-4" />
            Sign in to view cart
          </button>
          <Link href="/shop" className="btn-secondary">
            Browse shop
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
        <PageHeader title="Your cart is empty">Smartphones, chargers and mobile accessories are in the shop.</PageHeader>
        <Link href="/shop" className="btn-primary mt-8">
          Explore products
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const checkoutHref = `/checkout${appliedCoupon ? `?coupon=${appliedCoupon.code}` : ""}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-32 lg:pb-12 space-y-8">
      <PageHeader title={`Your cart (${totalItems})`}>
        Signed in as <strong className="text-navy-900">{customer.name}</strong> (+91 {customer.phone})
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 min-w-0 space-y-4">
          {hasFreeThreshold && (
            <div>
              <div className="flex items-center justify-between gap-3 text-sm">
                {freeDeliveryRemaining === 0 ? (
                  <span className="font-semibold text-emerald-700">
                    You get free doorstep delivery (within 20 KM).
                  </span>
                ) : (
                  <span className="text-navy-700">
                    Add <strong className="text-primary tabular">{formatINR(freeDeliveryRemaining)}</strong> more for{" "}
                    <strong className="text-navy-900">free delivery</strong>
                  </span>
                )}
                <span className="text-slate-600 tabular shrink-0">{freeDeliveryProgress}%</span>
              </div>
              <div
                className="mt-2 h-2 bg-slate-200 rounded-full overflow-hidden"
                role="progressbar"
                aria-label="Progress to free delivery"
                aria-valuenow={freeDeliveryProgress}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <MotionConfig reducedMotion="user">
                  <motion.div
                    className={`h-full origin-left ${freeDeliveryRemaining === 0 ? "bg-emerald-500" : "bg-primary"}`}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: freeDeliveryProgress / 100 }}
                    transition={{ type: "spring", stiffness: 90, damping: 20 }}
                  />
                </MotionConfig>
              </div>
            </div>
          )}

          <ul className="border-t-2 border-navy-900 divide-y divide-slate-200 border-b border-b-slate-200">
            {items.map((item, i) => (
              <li
                key={item.productId}
                className="rise py-5 flex items-start gap-4 sm:gap-5"
                style={{ "--i": i } as React.CSSProperties}
              >
                <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-2xl bg-slate-100 overflow-hidden shrink-0">
                  <SafeImg
                    src={item.image || getProductImage("smartphones")}
                    fallback={getProductImage("smartphones")}
                    alt={item.name}
                    className="w-full h-full object-contain p-2 mix-blend-multiply"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-sans text-base font-semibold text-navy-900 line-clamp-2 leading-snug">
                        {item.name}
                      </h2>
                      <p className="text-sm text-slate-600 break-all">SKU: {item.sku}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      className="w-11 h-11 -mr-2 -mt-2 flex items-center justify-center rounded-full text-slate-500 hover:text-red-700 hover:bg-red-50 shrink-0"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="flex flex-wrap items-baseline gap-x-2 tabular">
                      <span className="text-lg font-bold text-navy-900">{formatINR(item.price * item.quantity)}</span>
                      {item.originalPrice && item.originalPrice > item.price && (
                        <span className="text-sm text-slate-500 line-through">
                          {formatINR(item.originalPrice * item.quantity)}
                        </span>
                      )}
                    </p>

                    <div className="flex items-center rounded-full border border-slate-300 bg-white">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        className="w-11 h-11 flex items-center justify-center rounded-full text-navy-900 hover:bg-slate-100"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center text-base font-bold text-navy-900 tabular">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        disabled={item.quantity >= item.maxStock}
                        className="w-11 h-11 flex items-center justify-center rounded-full text-navy-900 hover:bg-slate-100 disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex justify-between items-center gap-3">
            <button
              type="button"
              onClick={clearCart}
              className="min-h-11 text-sm font-semibold text-slate-600 hover:text-red-700"
            >
              Clear cart
            </button>
            <Link href="/shop" className="min-h-11 inline-flex items-center gap-2 text-sm font-semibold text-primary-700 hover:underline">
              Continue shopping
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Order summary and coupon */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 ruled space-y-5 min-w-0">
          <h2 className="section-title">Order summary</h2>

          <div>
            <label htmlFor="coupon" className="field-label">
              Discount coupon
            </label>
            <div className="flex gap-2">
              <input
                id="coupon"
                type="text"
                placeholder="WELCOME50, MUSTAFA100"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                className="field flex-1 min-w-0 uppercase"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                disabled={validatingCoupon}
                className="btn-secondary shrink-0 !px-5"
              >
                Apply
              </button>
            </div>

            {couponError && (
              <p role="alert" className="mt-2 text-sm text-red-700">
                {couponError}
              </p>
            )}

            {appliedCoupon && (
              <div className="step-in mt-2 flex items-center justify-between gap-3 text-sm text-emerald-700">
                <span>
                  <strong>{appliedCoupon.code}</strong> applied (-{formatINR(discountAmount)})
                </span>
                <button type="button" onClick={() => setAppliedCoupon(null)} className="min-h-11 font-semibold hover:underline">
                  Remove
                </button>
              </div>
            )}
          </div>

          <dl className="space-y-3 text-base text-navy-700 border-t border-slate-200 pt-4 tabular">
            <div className="flex justify-between gap-3">
              <dt>Subtotal ({totalItems} items)</dt>
              <dd className="font-semibold text-navy-900">{formatINR(subtotal)}</dd>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between gap-3 text-emerald-700 font-semibold">
                <dt>Coupon discount</dt>
                <dd>-{formatINR(discountAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <dt>Delivery (within 20 KM)</dt>
              <dd className="font-semibold text-navy-900">
                {estimatedDelivery === 0 ? "FREE" : formatINR(estimatedDelivery)}
              </dd>
            </div>
          </dl>

          <div className="flex justify-between items-baseline gap-3 border-t-2 border-navy-900 pt-4">
            <span className="font-semibold text-navy-900">Total amount</span>
            <span className="text-4xl font-extrabold text-navy-900 tabular">{formatINR(estimatedTotal)}</span>
          </div>

          <Link href={checkoutHref} className="btn-primary !hidden lg:!flex w-full !min-h-14 !text-base">
            Proceed to checkout
            <ArrowRight className="w-5 h-5" />
          </Link>

          <p className="text-sm text-slate-600">
            Doorstep delivery within 20 KM or free store pickup. Verified online payment via GPay, PhonePe, Cards.
          </p>
        </div>
      </div>

      {/* Mobile sticky checkout bar */}
      <div className="lg:hidden fixed bottom-16 inset-x-0 z-30 bg-white border-t border-slate-200 px-4 pt-2.5 pb-4 flex items-center justify-between gap-3">
        <div>
          <span className="text-sm text-slate-600 block">
            Total ({totalItems} {totalItems === 1 ? "item" : "items"})
          </span>
          <span className="text-xl font-extrabold text-navy-900 tabular">{formatINR(estimatedTotal)}</span>
        </div>
        <Link href={checkoutHref} className="btn-primary">
          Checkout
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
