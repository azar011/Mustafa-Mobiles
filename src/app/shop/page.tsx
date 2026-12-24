import { PageHeader } from "@/components/PageHeader";
import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ShopFiltersModal } from "@/components/ShopFiltersModal";
import { ShopProductCard } from "@/components/ShopProductCard";
import { Search, X } from "lucide-react";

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

  const catParam = categorySlug ? `category=${categorySlug}&` : "";
  const brandParam = brand ? `brand=${brand}&` : "";
  const sorts = [
    { id: "latest", label: "Latest" },
    { id: "price_asc", label: "Price: low to high" },
    { id: "price_desc", label: "Price: high to low" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <PageHeader title="Phones & accessories">
          Free delivery on orders ₹999+ within 20 KM, or free pickup from the shop. 100% genuine, with official brand
          warranty.
        </PageHeader>

        <form method="GET" action="/shop" role="search" className="relative w-full md:w-80 shrink-0">
          <label htmlFor="shop-search" className="sr-only">
            Search products
          </label>
          <input
            id="shop-search"
            type="text"
            name="search"
            placeholder="Search phones, chargers..."
            defaultValue={search || ""}
            className="field pl-11 pr-12"
          />
          <Search className="w-5 h-5 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" aria-hidden />
          {search && (
            <Link
              href={`/shop${categorySlug ? `?category=${categorySlug}` : ""}`}
              className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-slate-500 hover:text-navy-900"
              aria-label="Clear search"
            >
              <X className="w-5 h-5" />
            </Link>
          )}
        </form>
      </div>

      {/* Mobile filter bar and bottom sheets */}
      <ShopFiltersModal
        categories={categories}
        brands={brands}
        currentCategory={categorySlug}
        currentBrand={brand}
        currentSort={sort}
        search={search}
        totalProducts={products.length}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Desktop sidebar filters */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto space-y-8 pr-1">
            <nav aria-label="Categories" className="ruled">
              <h2 className="text-lg font-bold text-navy-900 mb-2">Categories</h2>
              <ul className="divide-y divide-slate-200">
                {[
                  { key: "all", href: "/shop", name: "All products", count: products.length, active: !categorySlug },
                  ...categories.map((c) => ({
                    key: c.id,
                    href: `/shop?category=${c.slug}${brand ? `&brand=${brand}` : ""}`,
                    name: c.name,
                    count: c._count.products,
                    active: categorySlug === c.slug,
                  })),
                ].map((item) => (
                  <li key={item.key}>
                    <Link
                      href={item.href}
                      aria-current={item.active ? "page" : undefined}
                      className={`flex min-h-11 items-center justify-between gap-3 text-sm transition-colors ${
                        item.active ? "font-bold text-primary" : "text-navy-700 hover:text-primary"
                      }`}
                    >
                      <span className="truncate">{item.name}</span>
                      <span className="tabular">{item.count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="Brands" className="ruled">
              <h2 className="text-lg font-bold text-navy-900 mb-3">Brands</h2>
              <div className="flex flex-wrap gap-2">
                {brands.map((b) => (
                  <Link
                    key={b}
                    href={`/shop?${catParam}brand=${b}`}
                    className={`inline-flex min-h-10 items-center px-4 rounded-full text-sm font-semibold border transition-colors ${
                      brand?.toLowerCase() === b.toLowerCase()
                        ? "bg-navy-900 text-white border-navy-900"
                        : "text-navy-700 border-slate-300 hover:border-navy-900"
                    }`}
                  >
                    {b}
                  </Link>
                ))}
              </div>
            </nav>
          </div>
        </aside>

        <main className="lg:col-span-9 space-y-6">
          {/* Desktop sorting bar */}
          <div className="hidden lg:flex items-center justify-between gap-4 border-b border-slate-200 text-sm text-slate-600">
            <span className="tabular">Showing {products.length} products</span>
            <div className="flex items-center gap-6">
              {sorts.map((s) => (
                <Link
                  key={s.id}
                  href={`/shop?${catParam}${brandParam}sort=${s.id}`}
                  aria-current={sort === s.id ? "true" : undefined}
                  className={`inline-flex min-h-11 items-center border-b-2 -mb-px font-semibold transition-colors ${
                    sort === s.id ? "border-primary text-primary" : "border-transparent hover:text-navy-900"
                  }`}
                >
                  {s.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Active filters */}
          {(categorySlug || brand || search) && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {[
                categorySlug && {
                  key: "category",
                  label: `Category: ${categories.find((c) => c.slug === categorySlug)?.name || categorySlug}`,
                  href: `/shop?${brandParam}${search ? `search=${encodeURIComponent(search)}` : ""}`,
                },
                brand && {
                  key: "brand",
                  label: `Brand: ${brand}`,
                  href: `/shop?${catParam}${search ? `search=${encodeURIComponent(search)}` : ""}`,
                },
                search && {
                  key: "search",
                  label: `“${search}”`,
                  href: `/shop?${catParam}${brand ? `brand=${brand}` : ""}`,
                },
              ].map(
                (chip) =>
                  chip && (
                    <Link
                      key={chip.key}
                      href={chip.href}
                      aria-label={`Remove filter ${chip.label}`}
                      className="inline-flex min-h-11 items-center gap-2 px-4 rounded-full bg-primary-50 text-primary-700 font-semibold hover:bg-primary-100"
                    >
                      {chip.label}
                      <X className="w-4 h-4" />
                    </Link>
                  )
              )}
              <Link href="/shop" className="inline-flex min-h-11 items-center px-2 font-semibold text-red-700 hover:underline">
                Clear all
              </Link>
            </div>
          )}

          {products.length === 0 ? (
            <div className="empty-state">
              <h2 className="text-2xl font-extrabold text-navy-900">No products found</h2>
              <p className="text-navy-700">Try adjusting your search or filters.</p>
              <Link href="/shop" className="btn-primary">
                Clear filters
              </Link>
            </div>
          ) : (
            <ul className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-6">
              {products.map((p, i) => (
                <li key={p.id} className="rise" style={{ "--i": i } as React.CSSProperties}>
                  <ShopProductCard product={p} />
                </li>
              ))}
            </ul>
          )}
        </main>
      </div>
    </div>
  );
}
