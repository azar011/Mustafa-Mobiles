"use client";

import React, { useState } from "react";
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
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

export default function CartPage() {
  const { items, updateQuantity, removeFromCart, clearCart, subtotal, totalItems } = useCart();
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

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

  const estimatedDelivery = subtotal >= 999 ? 0 : 40;
  const estimatedTotal = Math.max(0, subtotal - discountAmount + estimatedDelivery);

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-6">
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
          className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-accent hover:bg-blue-600 text-white font-bold text-sm shadow-md transition-all active:scale-95"
        >
          <span>Explore Products</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Shopping Cart</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Review your selected devices and accessories before checkout.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Cart items list */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs divide-y divide-slate-100">
            {items.map((item) => (
              <div key={item.productId} className="p-4 sm:p-6 flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
                <div className="w-20 h-20 rounded-2xl bg-slate-50 border border-slate-200 p-2 shrink-0 flex items-center justify-center">
                  <img src={item.image} alt={item.name} className="w-full h-full object-contain" />
                </div>

                <div className="flex-1 text-center sm:text-left space-y-1">
                  <h3 className="font-bold text-slate-900 text-sm line-clamp-2">{item.name}</h3>
                  <p className="text-xs text-slate-400">SKU: {item.sku}</p>
                  <p className="text-sm font-black text-slate-900 pt-1">{formatINR(item.price)}</p>
                </div>

                {/* Quantity Controls */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      className="p-2 text-slate-600 hover:text-slate-900"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center text-xs font-bold text-slate-900">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      className="p-2 text-slate-600 hover:text-slate-900"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId)}
                    className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center px-2">
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-semibold text-slate-500 hover:text-red-600"
            >
              Clear Cart
            </button>
            <Link href="/shop" className="text-xs font-bold text-accent hover:underline flex items-center gap-1">
              <span>Continue Shopping</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Order Summary & Coupon */}
        <div className="lg:col-span-4 space-y-5">
          {/* Coupon box */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-3">
            <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Tag className="w-4 h-4 text-accent" />
              Apply Discount Coupon
            </span>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. WELCOME50, MUSTAFA100"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs uppercase font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-accent"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                disabled={validatingCoupon}
                className="px-4 py-2 bg-slate-900 hover:bg-accent text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50"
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
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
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
                <span>Estimated Delivery (Within 20 KM)</span>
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
              className="w-full py-4 rounded-xl bg-accent hover:bg-blue-600 text-white font-black text-sm shadow-lg shadow-blue-500/25 transition-all text-center flex items-center justify-center gap-2 active:scale-95"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <div className="pt-2 text-[11px] text-slate-400 space-y-1">
              <p className="flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-accent" />
                Doorstep delivery available within 20 KM radius.
              </p>
              <p className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Verified online payment via UPI, Cards, Net Banking.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
