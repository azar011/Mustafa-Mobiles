import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/utils";
import { ShopFiltersModal } from "@/components/ShopFiltersModal";
import {
  ShoppingBag,
  Filter,
  Search,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Tag,
  Sparkles,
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
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-sm bg-white text-[#101828]"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
        </form>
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
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
              {products.map((p) => {
                const primaryImage =
                  p.images[0]?.url ||
                  "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=800&auto=format&fit=crop&q=80";
                return (
                  <Link
                    key={p.id}
                    href={`/shop/${p.slug}`}
                    className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-md hover:border-[#155EEF]/50 transition-all flex flex-col justify-between group active:scale-[0.98]"
                  >
                    <div>
                      {/* Product Image Container */}
                      <div className="relative aspect-[4/3] sm:aspect-square w-full bg-slate-50 p-2.5 sm:p-4 flex items-center justify-center overflow-hidden border-b border-slate-100">
                        <img
                          src={primaryImage}
                          alt={p.name}
                          loading="lazy"
                          className="object-contain w-full h-full group-hover:scale-105 transition-transform duration-300 drop-shadow-xs"
                        />
                        {p.discount > 0 && (
                          <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-[#12B76A] text-white font-black text-[9px] sm:text-[10px] shadow-xs">
                            {p.discount}% OFF
                          </span>
                        )}
                        <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-white/90 backdrop-blur-xs border border-slate-200 text-[#101828] font-bold text-[9px] sm:text-[10px]">
                          {p.brand}
                        </span>
                      </div>

                      {/* Product Title & Category */}
                      <div className="p-3 sm:p-4 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-bold text-[#155EEF] uppercase tracking-wider block">
                          {p.category.name}
                        </span>
                        <h3 className="text-xs sm:text-sm font-semibold text-[#101828] group-hover:text-[#155EEF] transition-colors line-clamp-2 leading-snug min-h-[2rem] sm:min-h-[2.5rem]">
                          {p.name}
                        </h3>
                      </div>
                    </div>

                    {/* Price & Action Row */}
                    <div className="p-3 sm:p-4 pt-0">
                      <div className="pt-2 border-t border-slate-100 flex items-baseline gap-1.5 flex-wrap">
                        <span className="text-sm sm:text-base font-black text-[#101828]">
                          {formatINR(p.sellingPrice)}
                        </span>
                        {p.originalPrice > p.sellingPrice && (
                          <span className="text-[10px] sm:text-[11px] text-[#667085] line-through">
                            {formatINR(p.originalPrice)}
                          </span>
                        )}
                        {p.discount > 0 && (
                          <span className="text-[10px] font-bold text-[#12B76A]">
                            {p.discount}% off
                          </span>
                        )}
                      </div>

                      <div className="mt-2 pt-2 border-t border-slate-100/60 flex items-center justify-between text-[10px]">
                        {p.stock > 0 ? (
                          <span className="text-[#12B76A] font-bold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#12B76A]"></span>
                            In Stock
                          </span>
                        ) : (
                          <span className="text-red-600 font-bold">Out of Stock</span>
                        )}
                        <span className="text-[#155EEF] font-bold flex items-center gap-0.5 group-hover:translate-x-1 transition-transform">
                          <span>View</span>
                          <span>→</span>
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
