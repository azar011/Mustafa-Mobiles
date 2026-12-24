"use client";

import React, { useState } from "react";
import { useCart } from "@/context/CartContext";
import { formatINR } from "@/lib/utils";
import Link from "next/link";
import { ShopProductCard } from "@/components/ShopProductCard";
import { ShoppingBag, Star, Plus, Minus, ArrowRight } from "lucide-react";
import { SafeImg } from "@/components/SafeImg";
import { Reveal } from "@/components/motion/Reveal";
import { getProductImage } from "@/lib/images";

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
    <div className="space-y-14 sm:space-y-16 pb-24 lg:pb-0">
      <div>
        <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-sm text-slate-600">
          <Link href="/" className="hidden sm:inline-flex min-h-11 items-center hover:text-primary">
            Home
          </Link>
          <span className="hidden sm:inline" aria-hidden>/</span>
          <Link href="/shop" className="inline-flex min-h-11 items-center hover:text-primary">
            Shop
          </Link>
          <span aria-hidden>/</span>
          <Link
            href={`/shop?category=${product.category.slug}`}
            className="inline-flex min-h-11 items-center whitespace-nowrap hover:text-primary"
          >
            {product.category.name}
          </Link>
          <span aria-hidden>/</span>
          <span className="min-w-0 truncate font-semibold text-navy-900">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-12 gap-y-10 items-start">
          {/* Gallery */}
          <div className="lg:col-span-7 space-y-3 min-w-0">
            <div className="aspect-square lg:aspect-[5/4] rounded-3xl bg-slate-100 overflow-hidden">
              <SafeImg
                key={selectedImage}
                src={selectedImage}
                fallback={getProductImage("smartphones")}
                alt={product.name}
                className="rise w-full h-full object-contain p-6 sm:p-10 mix-blend-multiply"
              />
            </div>

            {product.images && product.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto p-1">
                {product.images.map((img: any, i: number) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedImage(img.url)}
                    aria-label={`Show photo ${i + 1}`}
                    aria-pressed={selectedImage === img.url}
                    className={`w-20 h-20 rounded-2xl p-2 bg-slate-100 shrink-0 border-2 transition-colors ${
                      selectedImage === img.url ? "border-primary" : "border-transparent hover:border-slate-300"
                    }`}
                  >
                    <SafeImg
                      src={img.url}
                      fallback={getProductImage("smartphones")}
                      alt=""
                      className="w-full h-full object-contain mix-blend-multiply"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Price and buy block */}
          <div className="lg:col-span-5 lg:row-span-2 lg:sticky lg:top-24 min-w-0">
            <p className="flex flex-wrap gap-x-3 text-sm text-slate-600">
              <span className="font-semibold text-navy-900">{product.brand}</span>
              <span>SKU: {product.sku}</span>
            </p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-navy-900 leading-tight break-words">
              {product.name}
            </h1>

            <div className="mt-5 ruled">
              <p className="flex flex-wrap items-baseline gap-x-3 tabular">
                <span className="text-4xl sm:text-5xl font-extrabold text-navy-900">
                  {formatINR(product.sellingPrice)}
                </span>
                {product.originalPrice > product.sellingPrice && (
                  <span className="text-lg text-slate-500 line-through">{formatINR(product.originalPrice)}</span>
                )}
              </p>
              {(savings > 0 || product.discount > 0) && (
                <p className="mt-1 flex flex-wrap gap-x-3 font-semibold text-emerald-700 tabular">
                  {savings > 0 && <span>Save {formatINR(savings)}</span>}
                  {product.discount > 0 && <span>{product.discount}% off</span>}
                </p>
              )}
              <p className="mt-1 text-sm text-slate-600">Inclusive of taxes</p>

              <p className="mt-4 flex items-center gap-2 text-sm font-semibold">
                <span className={`w-2.5 h-2.5 rounded-full ${product.stock > 0 ? "bg-emerald-500" : "bg-red-500"}`} />
                {product.stock > 0 ? (
                  <span className="text-emerald-700">In stock ({product.stock} units available)</span>
                ) : (
                  <span className="text-red-700">Currently out of stock</span>
                )}
              </p>

              <div className="mt-5 flex items-center gap-4">
                <span className="text-sm font-semibold text-navy-900">Quantity</span>
                <div className="flex items-center rounded-full border border-slate-300 bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    aria-label="Decrease quantity"
                    className="w-11 h-11 flex items-center justify-center rounded-full text-navy-900 hover:bg-slate-100"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center text-base font-bold text-navy-900 tabular" aria-live="polite">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                    aria-label="Increase quantity"
                    className="w-11 h-11 flex items-center justify-center rounded-full text-navy-900 hover:bg-slate-100"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mt-5 hidden lg:flex flex-col gap-3">
                <button type="button" onClick={handleBuyNow} disabled={product.stock <= 0} className="btn-primary !min-h-14 !text-base">
                  Buy now
                  <ArrowRight className="w-5 h-5" />
                </button>
                {inCartItem ? (
                  <Link href="/cart" className="btn-secondary !min-h-14">
                    <ShoppingBag className="w-5 h-5" />
                    In cart ({inCartItem.quantity}), view cart
                  </Link>
                ) : (
                  <button type="button" onClick={handleAddToCart} disabled={product.stock <= 0} className="btn-secondary !min-h-14">
                    <ShoppingBag className="w-5 h-5" />
                    {added ? "Added to cart" : "Add to cart"}
                  </button>
                )}
              </div>
            </div>

            <ul className="mt-6 divide-y divide-slate-200 border-y border-slate-200 text-sm text-navy-700">
              <li className="py-3">{product.warrantyInfo || "1 Year Brand Warranty"}</li>
              <li className="py-3">
                <span className="font-semibold text-navy-900">Doorstep delivery:</span> within 20 KM of Mustafa Mobiles
                (Tiruchirappalli, Tamil Nadu). Customers beyond 20 KM can pick up from our physical shop.
              </li>
            </ul>
          </div>

          {/* Description and specifications */}
          <div className="lg:col-span-7 space-y-10 min-w-0">
            <p className="text-base text-navy-700 leading-relaxed max-w-2xl">{product.description}</p>

            {specs && Object.keys(specs).length > 0 && (
              <section className="ruled">
                <h2 className="section-title">Specifications</h2>
                <dl className="mt-4 divide-y divide-slate-200">
                  {Object.entries(specs).map(([key, val]: any) => (
                    <div key={key} className="grid grid-cols-3 gap-3 py-3 text-sm">
                      <dt className="text-slate-600 break-words">{key}</dt>
                      <dd className="col-span-2 font-semibold text-navy-900 break-words">{String(val)}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </div>
        </div>
      </div>

      {/* Reviews */}
      {product.reviews && product.reviews.length > 0 && (
        <section>
          <h2 className="section-title mb-6">Customer reviews</h2>
          <div className="grid md:grid-cols-2 gap-x-10 gap-y-8">
            {product.reviews.map((r: any, i: number) => (
              <Reveal key={r.id} delay={(i % 2) * 0.08}>
                <figure className="ruled">
                  <div className="flex gap-1" role="img" aria-label={`${r.rating || 5} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= (r.rating || 5) ? "fill-[#f79009] text-[#f79009]" : "text-slate-300"
                        }`}
                      />
                    ))}
                  </div>
                  <h3 className="mt-3 font-bold text-navy-900">{r.title}</h3>
                  <blockquote className="mt-1 text-navy-700 leading-relaxed">{r.comment}</blockquote>
                  <figcaption className="mt-2 text-sm font-semibold text-slate-600">{r.customer.name}</figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Related products */}
      {relatedProducts.length > 0 && (
        <section>
          <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
            <h2 className="section-title">You might also like</h2>
            <Link
              href={`/shop?category=${product.category.slug}`}
              className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary-700 hover:underline"
            >
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 sm:gap-x-6">
            {relatedProducts.map((rp) => (
              <ShopProductCard key={rp.id} product={rp} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile sticky buy bar, above the bottom nav */}
      <div className="lg:hidden fixed bottom-16 inset-x-0 z-30 bg-white border-t border-slate-200 px-4 pt-2.5 pb-4 flex items-center gap-3">
        {inCartItem ? (
          <Link href="/cart" className="btn-secondary flex-1 !px-3">
            <ShoppingBag className="w-4 h-4" />
            View cart ({inCartItem.quantity})
          </Link>
        ) : (
          <button type="button" onClick={handleAddToCart} disabled={product.stock <= 0} className="btn-secondary flex-1 !px-3">
            <ShoppingBag className="w-4 h-4" />
            {added ? "Added" : "Add to cart"}
          </button>
        )}
        <button type="button" onClick={handleBuyNow} disabled={product.stock <= 0} className="btn-primary flex-1 !px-3">
          Buy now
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
