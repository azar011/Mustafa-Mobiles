"use client";

import React, { useState, useEffect } from "react";
import { formatDate } from "@/lib/utils";
import { Star, CheckCircle2, Trash2, Loader2, AlertCircle, MessageSquareQuote, RotateCw } from "lucide-react";

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReviews = () => {
    setLoading(true);
    setError(null);
    fetch("/api/reviews")
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load reviews");
        return res.json();
      })
      .then((d) => setReviews(Array.isArray(d?.reviews) ? d.reviews : []))
      .catch((err) => {
        console.error(err);
        setError("Could not load reviews. Please refresh.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReviews();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Customer Testimonials & Reviews</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Verified ratings and feedback from customers for mobile repairs and product orders.
          </p>
        </div>

        <button
          type="button"
          onClick={loadReviews}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 shadow-xs w-max transition-colors"
        >
          <RotateCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#155EEF]" : ""}`} />
          <span>Refresh Reviews</span>
        </button>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#155EEF]" />
          <p className="text-xs mt-2">Loading customer reviews...</p>
        </div>
      ) : reviews.length === 0 ? (
        <div className="p-16 text-center space-y-2 bg-white rounded-3xl border border-slate-200 shadow-xs">
          <MessageSquareQuote className="w-10 h-10 mx-auto text-slate-300 stroke-[1.5]" />
          <p className="font-bold text-slate-700 text-sm">No customer reviews available yet</p>
          <p className="text-xs text-slate-400">Reviews submitted through the contact page will appear here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reviews.map((r) => {
            const ratingNum = Math.max(1, Math.min(5, Number(r?.rating) || 5));
            return (
              <div
                key={r?.id || Math.random()}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex gap-1 text-amber-400">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-3.5 h-3.5 ${
                            star <= ratingNum ? "fill-amber-400 text-amber-400" : "text-slate-200"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] text-slate-400">{formatDate(r?.createdAt)}</span>
                  </div>
                  <h4 className="font-bold text-slate-900 text-xs">
                    "{r?.title || "Customer Feedback"}"
                  </h4>
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {r?.comment || "No comment provided."}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-800">
                    {r?.name || r?.customer?.name || "Customer"}
                  </span>
                  <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1 font-bold text-[10px]">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    Verified
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
