"use client";

import React, { useState } from "react";
import { useCart } from "@/context/CartContext";
import { formatINR } from "@/lib/utils";
import Link from "next/link";
import { ShopProductCard } from "@/components/ShopProductCard";
import {
  ShoppingBag,
  Truck,
  ShieldCheck,
  CheckCircle2,
  Star,
  Plus,
  Minus,
  ArrowRight,
  MapPin,
} from "lucide-react";

export default function ProductDetailClient({
  product,
  relatedProducts = [],
}: {
  product: any;
  relatedProducts?: any[];
}) {
  const { items, addToCart, buyNow } = useCart();
  const [selectedImage, setSelectedImage] = useState(
    product.images?.[0]?.url || "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=800&auto=format&fit=crop&q=80"
  );
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const inCartItem = items.find((i) => i.productId === product.id);
  const savings = Math.max(0, (product.originalPrice || 0) - product.sellingPrice);

  const handleAddToCart = () => {
    const ok = addToCart(product, quantity);
    if (ok) {
      setAdded(true);
      setTimeout(() => setAdded(false), 2500);
    }
  };

  const handleBuyNow = () => {
    buyNow(product, quantity);
  };

  const specs = typeof product.specifications === "object" ? product.specifications : {};

  return (
    <div className="space-y-10 sm:space-y-12 pb-20 lg:pb-0">
      {/* Breadcrumb */}
      <nav className="text-xs text-slate-500 flex items-center gap-2">
        <Link href="/" className="hover:text-slate-900">Home</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-slate-900">Shop</Link>
        <span>/</span>
        <Link href={`/shop?category=${product.category.slug}`} className="hover:text-slate-900">
          {product.category.name}
        </Link>
        <span>/</span>
        <span className="text-slate-900 font-bold truncate">{product.name}</span>
      </nav>

      {/* Main Product Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-square rounded-3xl bg-white border border-slate-200 overflow-hidden p-6 flex items-center justify-center shadow-xs">
            <img
              src={selectedImage}
              alt={product.name}
              className="w-full h-full object-contain"
            />
            {product.discount > 0 && (
              <span className="absolute top-4 left-4 px-3 py-1 rounded-xl bg-red-600 text-white font-black text-xs shadow-md">
                {product.discount}% OFF
              </span>
            )}
          </div>

          {/* Thumbnails */}
          {product.images && product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {product.images.map((img: any) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImage(img.url)}
                  className={`w-20 h-20 rounded-2xl border p-2 bg-white shrink-0 transition-all ${
                    selectedImage === img.url
                      ? "border-accent ring-2 ring-accent/20"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <img src={img.url} alt="" className="w-full h-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Actions */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-accent font-bold text-xs uppercase tracking-wider">
                {product.brand}
              </span>
              <span className="text-xs text-slate-400">SKU: {product.sku}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {product.name}
            </h1>
          </div>

          {/* Pricing */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-4 bg-slate-50 rounded-2xl border border-slate-200">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="text-2xl sm:text-3xl font-black text-slate-900">
                {formatINR(product.sellingPrice)}
              </span>
              {product.originalPrice > product.sellingPrice && (
                <span className="text-sm sm:text-base text-slate-400 line-through">
                  {formatINR(product.originalPrice)}
                </span>
              )}
              {savings > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-black">
                  Save {formatINR(savings)}
                </span>
              )}
            </div>
            <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" />
              Inclusive of taxes
            </span>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            {product.description}
          </p>

          {/* Stock & Delivery Warning */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className={`w-2.5 h-2.5 rounded-full ${product.stock > 0 ? "bg-emerald-500" : "bg-red-500"}`} />
              {product.stock > 0 ? (
                <span className="text-emerald-700">In Stock ({product.stock} units available)</span>
              ) : (
                <span className="text-red-600">Currently Out of Stock</span>
              )}
            </div>

            <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-xl text-xs text-blue-900 flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-accent shrink-0 mt-0.5" />
              <span>
                <strong>Doorstep Delivery Policy:</strong> Home delivery available within 20 KM of Mustafa Mobiles (Tiruchirappalli, Tamil Nadu). Customers beyond 20 KM can pick up from our physical shop.
              </span>
            </div>
          </div>

          {/* Quantity & CTA */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center gap-4">
              <span className="text-xs font-bold text-slate-700">Quantity:</span>
              <div className="flex items-center border border-slate-300 rounded-xl bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="p-2.5 text-slate-500 hover:text-slate-900"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-bold text-sm text-slate-900">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                  className="p-2.5 text-slate-500 hover:text-slate-900"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {inCartItem ? (
                <Link
                  href="/cart"
                  className="py-3.5 px-6 rounded-xl border-2 border-[#155EEF] bg-[#eff4ff] text-[#155EEF] hover:bg-blue-100 font-bold text-sm transition-all flex items-center justify-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>In Cart ({inCartItem.quantity}) • View Cart</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={product.stock <= 0}
                  className="py-3.5 px-6 rounded-xl border-2 border-slate-900 text-slate-900 hover:bg-slate-900 hover:text-white font-bold text-sm transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{added ? "Added to Cart ✓" : "Add to Cart"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleBuyNow}
                disabled={product.stock <= 0}
                className="py-3.5 px-6 rounded-xl bg-accent hover:bg-blue-600 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
              >
                <span>Buy Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Guarantee Badges */}
          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>{product.warrantyInfo || "1 Year Brand Warranty"}</span>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-accent" />
              <span>20 KM Delivery or Store Pickup</span>
            </div>
          </div>
        </div>
      </div>

      {/* Specifications Table */}
      {specs && Object.keys(specs).length > 0 && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-lg font-black text-slate-900">Technical Specifications</h3>
          <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100 text-xs sm:text-sm">
            {Object.entries(specs).map(([key, val]: any) => (
              <div key={key} className="grid grid-cols-3 p-3.5 hover:bg-slate-50">
                <span className="font-bold text-slate-500">{key}</span>
                <span className="col-span-2 text-slate-900 font-medium">{String(val)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Customer Reviews for this product */}
      {product.reviews && product.reviews.length > 0 && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-lg font-black text-slate-900">Verified Customer Reviews</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {product.reviews.map((r: any) => (
              <div key={r.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50 space-y-2">
                <div className="flex items-center gap-1 text-highlight">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-3.5 h-3.5 ${
                        star <= (r.rating || 5) ? "fill-amber-400 text-amber-400" : "text-slate-300"
                      }`}
                    />
                  ))}
                </div>
                <h4 className="font-bold text-slate-900 text-xs">{r.title}</h4>
                <p className="text-xs text-slate-600">{r.comment}</p>
                <p className="text-[10px] text-slate-400 font-semibold">{r.customer.name}</p>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Related Products ("You Might Also Like") */}
      {relatedProducts.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg sm:text-xl font-black text-slate-900">
              You Might Also Like
            </h3>
            <Link
              href={`/shop?category=${product.category.slug}`}
              className="text-xs font-bold text-[#155EEF] hover:underline flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {relatedProducts.map((rp) => (
              <ShopProductCard key={rp.id} product={rp} />
            ))}
          </div>
        </div>
      )}

      {/* Mobile Sticky Bottom Action Bar (above MobileBottomNav) */}
      <div className="lg:hidden fixed bottom-16 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-2.5 flex items-center gap-2.5 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
        {inCartItem ? (
          <Link
            href="/cart"
            className="flex-1 py-3 px-3 rounded-xl border-2 border-[#155EEF] bg-[#eff4ff] text-[#155EEF] font-bold text-xs flex items-center justify-center gap-1.5"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>View Cart ({inCartItem.quantity})</span>
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={product.stock <= 0}
            className="flex-1 py-3 px-3 rounded-xl border-2 border-[#101828] text-[#101828] font-bold text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 active:scale-[0.98]"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{added ? "Added ✓" : "Add to Cart"}</span>
          </button>
        )}
        <button
          type="button"
          onClick={handleBuyNow}
          disabled={product.stock <= 0}
          className="flex-1 py-3 px-3 rounded-xl bg-[#155EEF] text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-50 active:scale-[0.98]"
        >
          <span>Buy Now • {formatINR(product.sellingPrice)}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
