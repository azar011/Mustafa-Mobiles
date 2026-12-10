"use client";

import React from "react";
import Link from "next/link";
import { ShoppingBag, Plus, Minus, Star, ShieldCheck } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { useCart } from "@/context/CartContext";

interface ShopProductCardProps {
  product: {
    id: string;
    name: string;
    slug: string;
    sku: string;
    brand: string;
    sellingPrice: number;
    originalPrice: number;
    discount: number;
    stock: number;
    category: { name: string };
    images: { url: string }[];
    reviews?: { rating: number }[];
  };
}

export function ShopProductCard({ product }: ShopProductCardProps) {
  const { items, addToCart, updateQuantity } = useCart();

  const primaryImage =
    product.images?.[0]?.url ||
    "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=800&auto=format&fit=crop&q=80";

  const cartItem = items.find((i) => i.productId === product.id);
  const savings = Math.max(0, (product.originalPrice || 0) - product.sellingPrice);

  const reviewCount = product.reviews?.length || 0;
  const avgRating =
    reviewCount > 0
      ? (
          product.reviews!.reduce((sum, r) => sum + (r.rating || 5), 0) /
          reviewCount
        ).toFixed(1)
      : null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/85 overflow-hidden shadow-xs hover:shadow-md hover:border-[#155EEF]/40 transition-all flex flex-col justify-between group">
      <Link href={`/shop/${product.slug}`} className="block">
        {/* Product Image Container */}
        <div className="relative aspect-[4/3] sm:aspect-square w-full bg-slate-50 p-2.5 sm:p-4 flex items-center justify-center overflow-hidden border-b border-slate-100">
          <img
            src={primaryImage}
            alt={product.name}
            loading="lazy"
            className="object-contain w-full h-full group-hover:scale-105 transition-transform duration-300 drop-shadow-xs"
          />
          {product.discount > 0 && (
            <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-[#12B76A] text-white font-black text-[9px] sm:text-[10px] shadow-xs">
              {product.discount}% OFF
            </span>
          )}
          <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-white/95 backdrop-blur-xs border border-slate-200 text-[#101828] font-bold text-[9px] sm:text-[10px]">
            {product.brand}
          </span>
          {product.stock > 0 && product.stock <= 5 && (
            <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-bold text-[9px]">
              Only {product.stock} left
            </span>
          )}
        </div>

        {/* Product Title & Rating */}
        <div className="p-3 sm:p-4 pb-2 space-y-1.5">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[9px] sm:text-[10px] font-bold text-[#155EEF] uppercase tracking-wider truncate">
              {product.category.name}
            </span>
            {avgRating ? (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-bold shrink-0">
                <span>{avgRating}</span>
                <Star className="w-2.5 h-2.5 fill-current" />
                <span className="opacity-85">({reviewCount})</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-emerald-700 shrink-0">
                <ShieldCheck className="w-3 h-3" />
                <span className="hidden sm:inline">Assured</span>
              </span>
            )}
          </div>
          <h3 className="text-xs sm:text-sm font-bold text-[#101828] group-hover:text-[#155EEF] transition-colors line-clamp-2 leading-snug min-h-[2rem] sm:min-h-[2.5rem]">
            {product.name}
          </h3>
        </div>
      </Link>

      {/* Pricing & Direct Add-to-Cart */}
      <div className="p-3 sm:p-4 pt-0 space-y-2.5">
        <Link href={`/shop/${product.slug}`} className="block pt-2 border-t border-slate-100">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-sm sm:text-base font-black text-[#101828]">
              {formatINR(product.sellingPrice)}
            </span>
            {product.originalPrice > product.sellingPrice && (
              <span className="text-[10px] sm:text-[11px] text-[#667085] line-through">
                {formatINR(product.originalPrice)}
              </span>
            )}
          </div>
          {savings > 0 && (
            <span className="text-[10px] font-bold text-[#12B76A] block mt-0.5">
              Save {formatINR(savings)}
            </span>
          )}
        </Link>

        {/* E-com Add to Cart / Live Stepper */}
        {product.stock <= 0 ? (
          <button
            type="button"
            disabled
            className="w-full py-2 px-3 rounded-xl bg-slate-100 text-slate-400 font-bold text-[11px] sm:text-xs cursor-not-allowed"
          >
            Out of Stock
          </button>
        ) : cartItem ? (
          <div className="flex items-center justify-between rounded-xl border border-[#155EEF] bg-[#eff4ff] overflow-hidden">
            <button
              type="button"
              onClick={() => updateQuantity(product.id, cartItem.quantity - 1)}
              className="px-3 py-2 text-[#155EEF] hover:bg-blue-100 transition-colors"
              aria-label="Decrease quantity"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <Link
              href="/cart"
              className="flex-1 text-center text-xs font-black text-[#155EEF] py-2"
            >
              {cartItem.quantity} in Cart
            </Link>
            <button
              type="button"
              onClick={() => updateQuantity(product.id, cartItem.quantity + 1)}
              disabled={cartItem.quantity >= product.stock}
              className="px-3 py-2 text-[#155EEF] hover:bg-blue-100 transition-colors disabled:opacity-40"
              aria-label="Increase quantity"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => addToCart(product, 1)}
            className="w-full py-2 px-3 rounded-xl bg-[#101828] hover:bg-[#155EEF] text-white font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all active:scale-[0.98]"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Add to Cart</span>
          </button>
        )}
      </div>
    </div>
  );
}
