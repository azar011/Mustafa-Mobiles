import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ShopFiltersModal } from "@/components/ShopFiltersModal";
import { ShopProductCard } from "@/components/ShopProductCard";
import {
  ShoppingBag,
  Filter,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  RotateCcw,
  X,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const categorySlug = typeof params.category === "string" ? params.category : undefined;
  const brand = typeof params.brand === "string" ? params.brand : undefined;
  const sort = typeof params.sort === "string" ? params.sort : "latest";
  const search = typeof params.search === "string" ? params.search : undefined;

  // Build filter query
  const where: any = { isActive: true };
  if (categorySlug) where.category = { slug: categorySlug };
  if (brand) where.brand = { equals: brand, mode: "insensitive" };
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { description: { contains: search, mode: "insensitive" } },
      { brand: { contains: search, mode: "insensitive" } },
    ];
  }

  let orderBy: any = { createdAt: "desc" };
  if (sort === "price_asc") orderBy = { sellingPrice: "asc" };
  if (sort === "price_desc") orderBy = { sellingPrice: "desc" };

  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      include: {
        category: true,
        images: { where: { isPrimary: true } },
        reviews: { where: { isApproved: true }, select: { rating: true } },
      },
    }),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { products: true } } },
    }),
  ]);

  const brands = ["Apple", "Samsung", "OnePlus", "Xiaomi", "boAt", "Sony", "JBL", "Anker", "Spigen", "ESR", "SanDisk"];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200/90 pb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eff4ff] text-[#155EEF] font-bold text-xs uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            Official Mustafa Mobile Store
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#101828] tracking-tight mt-1.5">
            Smartphones & Accessories
          </h1>
          <p className="text-xs sm:text-sm text-[#667085] mt-1">
            Genuine devices with warranty. Doorstep delivery available within 20 KM or in-store pickup.
          </p>
        </div>

        {/* Search Input Form */}
        <form method="GET" action="/shop" className="relative w-full md:w-80">
          <input
            type="text"
            name="search"
            placeholder="Search phones, chargers..."
            defaultValue={search || ""}
            className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-sm bg-white text-[#101828]"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          {search && (
            <Link
              href={`/shop${categorySlug ? `?category=${categorySlug}` : ""}`}
              className="absolute right-3 top-3 text-slate-400 hover:text-slate-700"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </Link>
          )}
        </form>
      </div>

      {/* E-Commerce Trust & Perks Strip */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4 bg-white p-3 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs text-[10px] sm:text-xs">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-blue-50 text-[#155EEF] flex items-center justify-center shrink-0">
            <Truck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-[#101828] truncate">Free Delivery</p>
            <p className="text-slate-500 hidden sm:block">On orders ₹999+ (20 KM)</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-[#101828] truncate">100% Genuine</p>
            <p className="text-slate-500 hidden sm:block">Official brand warranty</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-[#101828] truncate">Store Pickup</p>
            <p className="text-slate-500 hidden sm:block">Zero fee at Trichy hub</p>
          </div>
        </div>
      </div>

      {/* MOBILE-ONLY FLIPKART-STYLE FILTER BAR & BOTTOM SHEETS */}
      <ShopFiltersModal
        categories={categories}
        brands={brands}
        currentCategory={categorySlug}
        currentBrand={brand}
        currentSort={sort}
        search={search}
        totalProducts={products.length}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* DESKTOP-ONLY SIDEBAR FILTERS (Hidden on Mobile) */}
        <aside className="hidden lg:block lg:col-span-3 space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs space-y-5 sticky top-24">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 font-bold text-sm text-[#101828]">
              <Filter className="w-4 h-4 text-[#155EEF]" />
              <span>Categories</span>
            </div>

            <div className="space-y-1.5 text-xs">
              <Link
                href="/shop"
                className={`flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-colors ${
                  !categorySlug ? "bg-[#155EEF] text-white font-bold" : "text-[#344054] hover:bg-slate-50"
                }`}
              >
                <span>All Products</span>
                <span className="text-[11px] opacity-80">{products.length}</span>
              </Link>
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/shop?category=${c.slug}${brand ? `&brand=${brand}` : ""}`}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-colors ${
                    categorySlug === c.slug ? "bg-[#155EEF] text-white font-bold" : "text-[#344054] hover:bg-slate-50"
                  }`}
                >
                  <span className="truncate">{c.name}</span>
                  <span className="text-[11px] opacity-80">{c._count.products}</span>
                </Link>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-100">
              <h4 className="font-bold text-xs text-[#101828] mb-2">Filter by Brand</h4>
              <div className="flex flex-wrap gap-1.5">
                {brands.map((b) => (
                  <Link
                    key={b}
                    href={`/shop?${categorySlug ? `category=${categorySlug}&` : ""}brand=${b}`}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                      brand?.toLowerCase() === b.toLowerCase()
                        ? "bg-[#101828] text-white border-[#101828]"
                        : "bg-slate-50 text-[#344054] border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    {b}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Products Grid */}
        <main className="lg:col-span-9 space-y-6">
          {/* DESKTOP-ONLY SORTING BAR */}
          <div className="hidden lg:flex items-center justify-between text-xs text-[#667085] bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-xs">
            <span>Showing {products.length} products</span>
            <div className="flex items-center gap-2">
              <span>Sort:</span>
              <Link
                href={`/shop?${categorySlug ? `category=${categorySlug}&` : ""}${brand ? `brand=${brand}&` : ""}sort=latest`}
                className={`px-2 py-1 rounded-md font-semibold ${sort === "latest" ? "bg-[#eff4ff] text-[#155EEF]" : "hover:text-[#101828]"}`}
              >
                Latest
              </Link>
              <Link
                href={`/shop?${categorySlug ? `category=${categorySlug}&` : ""}${brand ? `brand=${brand}&` : ""}sort=price_asc`}
                className={`px-2 py-1 rounded-md font-semibold ${sort === "price_asc" ? "bg-[#eff4ff] text-[#155EEF]" : "hover:text-[#101828]"}`}
              >
                Price: Low to High
              </Link>
              <Link
                href={`/shop?${categorySlug ? `category=${categorySlug}&` : ""}${brand ? `brand=${brand}&` : ""}sort=price_desc`}
                className={`px-2 py-1 rounded-md font-semibold ${sort === "price_desc" ? "bg-[#eff4ff] text-[#155EEF]" : "hover:text-[#101828]"}`}
              >
                Price: High to Low
              </Link>
            </div>
          </div>

          {/* Active Filter Chips */}
          {(categorySlug || brand || search) && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500 font-semibold">Active filters:</span>
              {categorySlug && (
                <Link
                  href={`/shop?${brand ? `brand=${brand}&` : ""}${search ? `search=${encodeURIComponent(search)}` : ""}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#eff4ff] text-[#155EEF] border border-blue-200 font-bold"
                >
                  <span>Category: {categories.find((c) => c.slug === categorySlug)?.name || categorySlug}</span>
                  <X className="w-3 h-3" />
                </Link>
              )}
              {brand && (
                <Link
                  href={`/shop?${categorySlug ? `category=${categorySlug}&` : ""}${search ? `search=${encodeURIComponent(search)}` : ""}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 border border-slate-200 font-bold"
                >
                  <span>Brand: {brand}</span>
                  <X className="w-3 h-3" />
                </Link>
              )}
              {search && (
                <Link
                  href={`/shop?${categorySlug ? `category=${categorySlug}&` : ""}${brand ? `brand=${brand}` : ""}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold"
                >
                  <span>&ldquo;{search}&rdquo;</span>
                  <X className="w-3 h-3" />
                </Link>
              )}
              <Link
                href="/shop"
                className="text-red-600 font-bold hover:underline ml-1"
              >
                Clear All
              </Link>
            </div>
          )}

          {products.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 space-y-3">
              <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-[#101828]">No products found</h3>
              <p className="text-xs text-[#667085]">Try adjusting your search or filters.</p>
              <Link href="/shop" className="inline-block px-4 py-2 bg-[#101828] text-white rounded-xl text-xs font-bold">
                Clear Filters
              </Link>
            </div>
          ) : (
            /* FLIPKART-STYLE 2-COLUMN RESPONSIVE PRODUCT GRID */
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
              {products.map((p) => (
                <ShopProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
