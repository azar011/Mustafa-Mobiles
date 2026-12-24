"use client";

import React, { useState, useEffect } from "react";
import { AdminTitle, StatusChip, Loading, EmptyState } from "@/components/admin/ui";
import { formatDate } from "@/lib/utils";
import { Star, AlertCircle, RotateCw } from "lucide-react";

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
    <div className="space-y-5">
      <AdminTitle title="Reviews" sub="Ratings and feedback from customers for mobile repairs and product orders.">
        <button type="button" onClick={loadReviews} className="adm-btn adm-btn-secondary">
          <RotateCw className={`h-4 w-4 ${loading ? "animate-spin text-primary" : ""}`} />
          Refresh reviews
        </button>
      </AdminTitle>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {loading ? (
        <Loading text="Loading customer reviews..." />
      ) : reviews.length === 0 ? (
        <EmptyState title="No customer reviews available yet">Reviews submitted through the contact page will appear here.</EmptyState>
      ) : (
        <ul className="divide-y divide-slate-200 border-t-2 border-navy-900">
          {reviews.map((r, i) => {
            const ratingNum = Math.max(1, Math.min(5, Number(r?.rating) || 5));
            return (
              <li key={r?.id || Math.random()} className="rise py-4" style={{ "--i": i } as React.CSSProperties}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="flex gap-0.5" role="img" aria-label={`${ratingNum} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} className={`h-4 w-4 ${star <= ratingNum ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
                    ))}
                  </span>
                  <span className="text-sm font-bold text-navy-900">{r?.name || r?.customer?.name || "Customer"}</span>
                  <StatusChip tone="green">Verified</StatusChip>
                  <span className="text-sm text-slate-600 sm:ml-auto">{formatDate(r?.createdAt)}</span>
                </div>
                <h2 className="mt-2 text-base font-bold text-navy-900">&ldquo;{r?.title || "Customer Feedback"}&rdquo;</h2>
                <p className="mt-1 max-w-[70ch] text-sm leading-relaxed text-slate-700">{r?.comment || "No comment provided."}</p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
