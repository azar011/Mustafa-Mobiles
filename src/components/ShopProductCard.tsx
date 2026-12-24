"use client";

import React from "react";
import Link from "next/link";
import { ShoppingBag, Plus, Minus, Star } from "lucide-react";
import { SafeImg } from "@/components/SafeImg";
import { getProductImage } from "@/lib/images";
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
    <div className="group flex h-full flex-col">
      <Link href={`/shop/${product.slug}`} className="block">
        <div className="aspect-square rounded-3xl bg-slate-100 overflow-hidden">
          <SafeImg
            src={primaryImage}
            fallback={getProductImage("smartphones")}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-contain p-4 mix-blend-multiply transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-2"
          />
        </div>

        <p className="mt-3 flex flex-wrap gap-x-3 text-sm text-slate-600">
          <span className="font-semibold text-navy-900">{product.brand}</span>
          <span>{product.category.name}</span>
        </p>
        <h3 className="mt-1 text-sm sm:text-base font-semibold text-navy-900 group-hover:text-primary transition-colors line-clamp-2 leading-snug min-h-[2.75em]">
          {product.name}
        </h3>
        {avgRating && (
          <p className="mt-1 flex items-center gap-1 text-sm text-slate-600 tabular">
            <Star className="w-4 h-4 fill-current text-[#f79009]" aria-hidden />
            <span className="sr-only">Rated</span>
            <span className="font-semibold text-navy-900">{avgRating}</span>
            <span>({reviewCount})</span>
          </p>
        )}
        <p className="mt-2 flex flex-wrap items-baseline gap-x-2 tabular">
          <span className="text-lg sm:text-xl font-bold text-navy-900">{formatINR(product.sellingPrice)}</span>
          {product.originalPrice > product.sellingPrice && (
            <span className="text-sm text-slate-500 line-through">{formatINR(product.originalPrice)}</span>
          )}
        </p>
        {(savings > 0 || product.discount > 0) && (
          <p className="flex flex-wrap gap-x-2 text-sm font-semibold text-emerald-700 tabular">
            {savings > 0 && <span>Save {formatINR(savings)}</span>}
            {product.discount > 0 && <span>{product.discount}% off</span>}
          </p>
        )}
        {product.stock > 0 && product.stock <= 5 && (
          <p className="text-sm font-semibold text-amber-800">Only {product.stock} left</p>
        )}
      </Link>

      <div className="mt-auto pt-3">
        {product.stock <= 0 ? (
          <button
            type="button"
            disabled
            className="w-full min-h-11 rounded-full bg-slate-100 text-sm font-semibold text-slate-600 cursor-not-allowed"
          >
            Out of stock
          </button>
        ) : cartItem ? (
          <div className="step-in flex items-center justify-between rounded-full border-2 border-primary bg-primary-50">
            <button
              type="button"
              onClick={() => updateQuantity(product.id, cartItem.quantity - 1)}
              className="w-11 h-11 shrink-0 flex items-center justify-center rounded-full text-primary-700 hover:bg-primary-100"
              aria-label="Decrease quantity"
            >
              <Minus className="w-4 h-4" />
            </button>
            <Link
              href="/cart"
              className="flex-1 min-h-11 flex items-center justify-center text-sm font-bold text-primary-700 whitespace-nowrap tabular"
            >
              {cartItem.quantity} in cart
            </Link>
            <button
              type="button"
              onClick={() => updateQuantity(product.id, cartItem.quantity + 1)}
              disabled={cartItem.quantity >= product.stock}
              className="w-11 h-11 shrink-0 flex items-center justify-center rounded-full text-primary-700 hover:bg-primary-100 disabled:opacity-40"
              aria-label="Increase quantity"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => addToCart(product, 1)}
            className="w-full min-h-11 rounded-full border-2 border-navy-900 text-sm font-semibold text-navy-900 flex items-center justify-center gap-2 transition-colors hover:bg-navy-900 hover:text-white"
          >
            <ShoppingBag className="w-4 h-4" />
            Add to cart
          </button>
        )}
      </div>
    </div>
  );
}
