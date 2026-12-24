"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SlidersHorizontal, ArrowUpDown, X, Check } from "lucide-react";

interface Category {
  id: string;
  name: string;
  slug: string;
  _count: { products: number };
}

interface ShopFiltersModalProps {
  categories: Category[];
  brands: string[];
  currentCategory?: string;
  currentBrand?: string;
  currentSort?: string;
  search?: string;
  totalProducts: number;
}

export function ShopFiltersModal({
  categories,
  brands,
  currentCategory,
  currentBrand,
  currentSort = "latest",
  search,
  totalProducts,
}: ShopFiltersModalProps) {
  const router = useRouter();
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"category" | "brand" | "sort">("category");

  // Temporary selection state inside modal
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(currentCategory);
  const [selectedBrand, setSelectedBrand] = useState<string | undefined>(currentBrand);
  const [selectedSort, setSelectedSort] = useState<string>(currentSort);

  // Active filter count
  const activeFiltersCount = (currentCategory ? 1 : 0) + (currentBrand ? 1 : 0);

  const sortOptions = [
    { id: "latest", label: "Newest Arrivals / Latest" },
    { id: "price_asc", label: "Price: Low to High" },
    { id: "price_desc", label: "Price: High to Low" },
  ];

  const currentSortLabel =
    sortOptions.find((s) => s.id === currentSort)?.label || "Latest";

  const handleApplyFilters = () => {
    const params = new URLSearchParams();
    if (selectedCategory) params.set("category", selectedCategory);
    if (selectedBrand) params.set("brand", selectedBrand);
    if (selectedSort && selectedSort !== "latest") params.set("sort", selectedSort);
    if (search) params.set("search", search);

    setIsFilterOpen(false);
    router.push(`/shop?${params.toString()}`);
  };

  const handleApplySort = (sortId: string) => {
    setSelectedSort(sortId);
    const params = new URLSearchParams();
    if (currentCategory) params.set("category", currentCategory);
    if (currentBrand) params.set("brand", currentBrand);
    if (sortId !== "latest") params.set("sort", sortId);
    if (search) params.set("search", search);

    setIsSortOpen(false);
    router.push(`/shop?${params.toString()}`);
  };

  const handleClearAll = () => {
    setSelectedCategory(undefined);
    setSelectedBrand(undefined);
    setSelectedSort("latest");
    setIsFilterOpen(false);
    router.push("/shop");
  };

  const pill = (active: boolean) =>
    `inline-flex min-h-11 items-center px-5 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 border transition-colors ${
      active ? "bg-navy-900 text-white border-navy-900" : "bg-white text-navy-700 border-slate-300"
    }`;

  const option = (key: string, label: string, isSelected: boolean, onSelect: () => void) => (
    <button
      key={key}
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      className="w-full min-h-12 flex items-center justify-between gap-3 text-left text-base"
    >
      <span className={isSelected ? "text-primary font-bold" : "text-navy-700"}>{label}</span>
      <span
        className={`w-5 h-5 shrink-0 rounded-full border-2 flex items-center justify-center ${
          isSelected ? "border-primary bg-primary text-white" : "border-slate-300"
        }`}
      >
        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
      </span>
    </button>
  );

  return (
    <div className="lg:hidden space-y-3">
      {/* Category row */}
      <div className="flex items-center gap-2 overflow-x-auto -mx-4 px-4 sm:-mx-6 sm:px-6 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Link href="/shop" className={pill(!currentCategory)}>
          All
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/shop?category=${c.slug}${currentBrand ? `&brand=${currentBrand}` : ""}${currentSort !== "latest" ? `&sort=${currentSort}` : ""}`}
            className={pill(currentCategory === c.slug)}
          >
            {c.name}
          </Link>
        ))}
      </div>

      {/* Sort and filter triggers */}
      <div className="grid grid-cols-2 divide-x divide-slate-200 border-y border-slate-200">
        <button
          type="button"
          onClick={() => setIsSortOpen(true)}
          className="min-h-12 min-w-0 flex items-center justify-center gap-2 px-2 text-sm font-semibold text-navy-900"
        >
          <ArrowUpDown className="w-4 h-4 text-primary shrink-0" />
          <span className="truncate">
            Sort: {currentSort === "latest" ? "Latest" : currentSort === "price_asc" ? "Low to High" : "High to Low"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSelectedCategory(currentCategory);
            setSelectedBrand(currentBrand);
            setSelectedSort(currentSort);
            setIsFilterOpen(true);
          }}
          className="min-h-12 flex items-center justify-center gap-2 px-2 text-sm font-semibold text-navy-900"
        >
          <SlidersHorizontal className="w-4 h-4 text-primary" />
          <span>Filters</span>
          {activeFiltersCount > 0 && (
            <span className="w-6 h-6 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center tabular">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>

      {/* Sort sheet */}
      {isSortOpen && (
        <div className="fixed inset-0 z-[70] bg-navy-950/60 flex items-end justify-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sort-title"
            className="rise bg-white w-full max-w-lg rounded-t-3xl px-5 pt-3 pb-[max(env(safe-area-inset-bottom),1.25rem)]"
          >
            <div className="flex items-center justify-between border-b-2 border-navy-900 py-2">
              <h2 id="sort-title" className="text-xl font-extrabold text-navy-900">
                Sort by
              </h2>
              <button
                type="button"
                onClick={() => setIsSortOpen(false)}
                aria-label="Close sort options"
                className="w-11 h-11 flex items-center justify-center rounded-full text-navy-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="divide-y divide-slate-200">
              {sortOptions.map((opt) =>
                option(opt.id, opt.label, currentSort === opt.id, () => handleApplySort(opt.id))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Filter sheet */}
      {isFilterOpen && (
        <div className="fixed inset-0 z-[70] bg-navy-950/60 flex items-end justify-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="filter-title"
            className="rise bg-white w-full max-w-lg rounded-t-3xl flex flex-col h-[75dvh] overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-3 border-b-2 border-navy-900">
              <h2 id="filter-title" className="text-xl font-extrabold text-navy-900">
                Filters
                {activeFiltersCount > 0 && (
                  <span className="ml-3 text-sm font-semibold text-primary-700 tabular">{activeFiltersCount} active</span>
                )}
              </h2>

              <div className="flex items-center gap-1">
                {(selectedCategory || selectedBrand) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory(undefined);
                      setSelectedBrand(undefined);
                    }}
                    className="min-h-11 px-3 text-sm font-semibold text-red-700 hover:underline"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsFilterOpen(false)}
                  aria-label="Close filters"
                  className="w-11 h-11 flex items-center justify-center rounded-full text-navy-700 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 flex overflow-hidden">
              <div className="w-32 shrink-0 bg-slate-50 border-r border-slate-200 overflow-y-auto">
                {(
                  [
                    { id: "category", label: "Category", marked: Boolean(selectedCategory) },
                    { id: "brand", label: "Brand", marked: Boolean(selectedBrand) },
                    { id: "sort", label: "Sort by", marked: selectedSort !== "latest" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    aria-pressed={activeTab === tab.id}
                    className={`w-full min-h-14 px-4 text-left text-sm font-semibold flex items-center justify-between border-l-4 ${
                      activeTab === tab.id
                        ? "bg-white text-primary border-primary"
                        : "text-navy-700 border-transparent"
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.marked && <span className="w-2 h-2 rounded-full bg-primary" />}
                  </button>
                ))}
              </div>

              <div key={activeTab} className="step-in flex-1 px-4 overflow-y-auto divide-y divide-slate-200">
                {activeTab === "category" && (
                  <>
                    {option("all", "All Categories", !selectedCategory, () => setSelectedCategory(undefined))}
                    {categories.map((c) =>
                      option(c.id, c.name, selectedCategory === c.slug, () => setSelectedCategory(c.slug))
                    )}
                  </>
                )}

                {activeTab === "brand" && (
                  <>
                    {option("all", "All Brands", !selectedBrand, () => setSelectedBrand(undefined))}
                    {brands.map((b) =>
                      option(b, b, selectedBrand?.toLowerCase() === b.toLowerCase(), () => setSelectedBrand(b))
                    )}
                  </>
                )}

                {activeTab === "sort" &&
                  sortOptions.map((opt) =>
                    option(opt.id, opt.label, selectedSort === opt.id, () => setSelectedSort(opt.id))
                  )}
              </div>
            </div>

            <div className="px-4 pt-3 pb-[max(env(safe-area-inset-bottom),0.875rem)] border-t border-slate-200 flex items-center gap-3">
              <button type="button" onClick={handleClearAll} className="btn-secondary w-1/3 !px-3">
                Clear all
              </button>
              <button type="button" onClick={handleApplyFilters} className="btn-primary flex-1">
                Apply filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
