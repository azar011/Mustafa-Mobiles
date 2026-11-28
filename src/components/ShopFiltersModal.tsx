"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  SlidersHorizontal,
  ArrowUpDown,
  X,
  Check,
  RotateCcw,
  Sparkles,
} from "lucide-react";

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

  return (
    <div className="lg:hidden space-y-3">
      {/* 1. Horizontal Category Pills (Like Flipkart/Amazon Category Bar) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-0.5 no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
        <Link
          href="/shop"
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all shrink-0 ${
            !currentCategory
              ? "bg-[#155EEF] text-white shadow-xs"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          All
        </Link>
        {categories.map((c) => {
          const isSelected = currentCategory === c.slug;
          return (
            <Link
              key={c.id}
              href={`/shop?category=${c.slug}${currentBrand ? `&brand=${currentBrand}` : ""}${currentSort !== "latest" ? `&sort=${currentSort}` : ""}`}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all shrink-0 ${
                isSelected
                  ? "bg-[#155EEF] text-white font-bold shadow-xs"
                  : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              {c.name}
            </Link>
          );
        })}
      </div>

      {/* 2. Flipkart-Style Action Bar (Sort By | Filters) */}
      <div className="grid grid-cols-2 bg-white rounded-xl border border-slate-200/90 shadow-xs divide-x divide-slate-100 overflow-hidden">
        {/* Sort Trigger Button */}
        <button
          type="button"
          onClick={() => setIsSortOpen(true)}
          className="flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <ArrowUpDown className="w-3.5 h-3.5 text-[#155EEF]" />
          <span className="truncate">Sort: {currentSort === "latest" ? "Latest" : currentSort === "price_asc" ? "Low to High" : "High to Low"}</span>
        </button>

        {/* Filter Trigger Button */}
        <button
          type="button"
          onClick={() => {
            setSelectedCategory(currentCategory);
            setSelectedBrand(currentBrand);
            setSelectedSort(currentSort);
            setIsFilterOpen(true);
          }}
          className="flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors relative"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#155EEF]" />
          <span>Filters</span>
          {activeFiltersCount > 0 && (
            <span className="w-5 h-5 rounded-full bg-[#155EEF] text-white font-black text-[10px] flex items-center justify-center">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>

      {/* 3. FLIPKART-STYLE SORT BOTTOM SHEET */}
      {isSortOpen && (
        <div className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs flex items-end justify-center animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-lg rounded-t-3xl shadow-2xl p-5 space-y-4 animate-in slide-in-from-bottom duration-200 safe-area-bottom">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 font-black text-sm text-[#101828]">
                <ArrowUpDown className="w-4 h-4 text-[#155EEF]" />
                <span>Sort Products By</span>
              </div>
              <button
                type="button"
                onClick={() => setIsSortOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1 divide-y divide-slate-100">
              {sortOptions.map((opt) => {
                const isSelected = currentSort === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleApplySort(opt.id)}
                    className="w-full py-3 flex items-center justify-between text-left text-xs font-bold transition-colors hover:text-[#155EEF]"
                  >
                    <span className={isSelected ? "text-[#155EEF]" : "text-slate-700"}>
                      {opt.label}
                    </span>
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        isSelected
                          ? "border-[#155EEF] bg-[#155EEF] text-white"
                          : "border-slate-300"
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 4. FLIPKART-STYLE FILTER BOTTOM SHEET (2-Pane Layout) */}
      {isFilterOpen && (
        <div className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs flex items-end justify-center animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-lg rounded-t-3xl shadow-2xl flex flex-col h-[75vh] animate-in slide-in-from-bottom duration-200">
            {/* Sheet Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#155EEF]" />
                <h3 className="font-black text-sm text-[#101828]">Filters</h3>
                {activeFiltersCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#eff4ff] text-[#155EEF] text-[10px] font-bold">
                    {activeFiltersCount} Active
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                {(selectedCategory || selectedBrand) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory(undefined);
                      setSelectedBrand(undefined);
                    }}
                    className="text-xs font-bold text-red-600 hover:underline"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsFilterOpen(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* 2-Pane Content Area */}
            <div className="flex-1 flex overflow-hidden">
              {/* Left Column: Filter Categories */}
              <div className="w-32 bg-slate-50 border-r border-slate-200 divide-y divide-slate-100 text-xs font-bold overflow-y-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab("category")}
                  className={`w-full p-3.5 text-left transition-colors relative flex items-center justify-between ${
                    activeTab === "category"
                      ? "bg-white text-[#155EEF]"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span>Category</span>
                  {selectedCategory && (
                    <span className="w-2 h-2 rounded-full bg-[#155EEF]"></span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("brand")}
                  className={`w-full p-3.5 text-left transition-colors relative flex items-center justify-between ${
                    activeTab === "brand"
                      ? "bg-white text-[#155EEF]"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span>Brand</span>
                  {selectedBrand && (
                    <span className="w-2 h-2 rounded-full bg-[#155EEF]"></span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("sort")}
                  className={`w-full p-3.5 text-left transition-colors relative flex items-center justify-between ${
                    activeTab === "sort"
                      ? "bg-white text-[#155EEF]"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span>Sort By</span>
                  {selectedSort !== "latest" && (
                    <span className="w-2 h-2 rounded-full bg-[#155EEF]"></span>
                  )}
                </button>
              </div>

              {/* Right Column: Options for Selected Tab */}
              <div className="flex-1 p-4 overflow-y-auto space-y-2 text-xs">
                {activeTab === "category" && (
                  <div className="space-y-1 divide-y divide-slate-100">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory(undefined)}
                      className="w-full py-2.5 flex items-center justify-between text-left font-semibold"
                    >
                      <span className={!selectedCategory ? "text-[#155EEF] font-bold" : "text-slate-700"}>
                        All Categories
                      </span>
                      <div
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          !selectedCategory
                            ? "border-[#155EEF] bg-[#155EEF] text-white"
                            : "border-slate-300"
                        }`}
                      >
                        {!selectedCategory && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </div>
                    </button>

                    {categories.map((c) => {
                      const isSelected = selectedCategory === c.slug;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedCategory(c.slug)}
                          className="w-full py-2.5 flex items-center justify-between text-left font-semibold"
                        >
                          <span className={isSelected ? "text-[#155EEF] font-bold" : "text-slate-700"}>
                            {c.name}
                          </span>
                          <div
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                              isSelected
                                ? "border-[#155EEF] bg-[#155EEF] text-white"
                                : "border-slate-300"
                            }`}
                          >
                            {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {activeTab === "brand" && (
                  <div className="space-y-1 divide-y divide-slate-100">
                    <button
                      type="button"
                      onClick={() => setSelectedBrand(undefined)}
                      className="w-full py-2.5 flex items-center justify-between text-left font-semibold"
                    >
                      <span className={!selectedBrand ? "text-[#155EEF] font-bold" : "text-slate-700"}>
                        All Brands
                      </span>
                      <div
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          !selectedBrand
                            ? "border-[#155EEF] bg-[#155EEF] text-white"
                            : "border-slate-300"
                        }`}
                      >
                        {!selectedBrand && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </div>
                    </button>

                    {brands.map((b) => {
                      const isSelected = selectedBrand?.toLowerCase() === b.toLowerCase();
                      return (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setSelectedBrand(b)}
                          className="w-full py-2.5 flex items-center justify-between text-left font-semibold"
                        >
                          <span className={isSelected ? "text-[#155EEF] font-bold" : "text-slate-700"}>
                            {b}
                          </span>
                          <div
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                              isSelected
                                ? "border-[#155EEF] bg-[#155EEF] text-white"
                                : "border-slate-300"
                            }`}
                          >
                            {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {activeTab === "sort" && (
                  <div className="space-y-1 divide-y divide-slate-100">
                    {sortOptions.map((opt) => {
                      const isSelected = selectedSort === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSelectedSort(opt.id)}
                          className="w-full py-2.5 flex items-center justify-between text-left font-semibold"
                        >
                          <span className={isSelected ? "text-[#155EEF] font-bold" : "text-slate-700"}>
                            {opt.label}
                          </span>
                          <div
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                              isSelected
                                ? "border-[#155EEF] bg-[#155EEF] text-white"
                                : "border-slate-300"
                            }`}
                          >
                            {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Sheet Footer */}
            <div className="p-3.5 border-t border-slate-200 bg-white flex items-center gap-3 safe-area-bottom">
              <button
                type="button"
                onClick={handleClearAll}
                className="w-1/3 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-colors"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={handleApplyFilters}
                className="w-2/3 py-2.5 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs shadow-sm transition-all active:scale-95"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
