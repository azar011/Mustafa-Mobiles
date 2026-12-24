"use client";

import { PageHeader } from "@/components/PageHeader";
import React, { useState } from "react";
import { SHOP_GOOGLE_MAPS } from "@/lib/images";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { Phone, ExternalLink, Star, CheckCircle2 } from "lucide-react";

export default function ContactPage() {
  const [reviewName, setReviewName] = useState("");
  const [reviewPhone, setReviewPhone] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [reviewError, setReviewError] = useState("");

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewName || !reviewPhone || !reviewComment) return;
    setReviewError("");

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: reviewName,
          phone: reviewPhone,
          rating: reviewRating,
          title: reviewTitle,
          comment: reviewComment,
        }),
      });
      if (res.ok) {
        setSubmitted(true);
        setReviewComment("");
        setReviewTitle("");
      } else {
        setReviewError((await res.json().catch(() => null))?.error || "Could not send your review. Please try again.");
      }
    } catch (err) {
      console.error(err);
      setReviewError("No connection. Please try again.");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-16 lg:space-y-24">
      <div className="space-y-10">
        <PageHeader title="Come to the shop">
          Walk in, call us, or send a WhatsApp message. We are in Subramaniyapuram, Trichy.
        </PageHeader>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Contact details */}
          <div className="lg:col-span-5 min-w-0">
            <dl className="ruled divide-y divide-slate-200 text-base">
              <div className="pb-5">
                <dt className="text-sm text-slate-600">Call the technician</dt>
                <dd>
                  <a
                    href="tel:+916380166056"
                    className="inline-flex min-h-11 items-center font-display text-3xl sm:text-4xl font-extrabold text-navy-900 tabular hover:text-primary"
                  >
                    +91 63801 66056
                  </a>
                </dd>
              </div>
              <div className="py-5">
                <dt className="text-sm text-slate-600">Mustafa Mobiles</dt>
                <dd className="mt-1 text-navy-900 leading-relaxed">
                  No. 5, Maraimalai Adigal Street, Near PKM Sports, Subramaniyapuram, Sangillyandapuram,
                  Tiruchirappalli, Tamil Nadu - 620020
                  <a
                    href="https://maps.app.goo.gl/b7Yb9sz7X8rMwiSX6"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 flex w-fit min-h-11 items-center gap-2 text-sm font-semibold text-primary-700 hover:underline"
                  >
                    Get driving directions on Google Maps
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </dd>
              </div>
              <div className="py-5">
                <dt className="text-sm text-slate-600">Working hours</dt>
                <dd className="mt-1 text-navy-900 tabular">
                  <span className="block font-semibold">Monday to Saturday: 9:30 AM - 10:00 PM</span>
                  <span className="block">Sunday: Closed</span>
                </dd>
              </div>
              <div className="py-5">
                <dt className="text-sm text-slate-600">Email</dt>
                <dd>
                  <a
                    href="mailto:support@mustafamobile.com"
                    className="inline-flex min-h-11 items-center text-navy-900 break-all hover:text-primary"
                  >
                    support@mustafamobile.com
                  </a>
                </dd>
              </div>
            </dl>

            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href="https://wa.me/916380166056"
                target="_blank"
                rel="noreferrer"
                className="btn-primary !bg-emerald-600 hover:!bg-[#065f46]"
              >
                <WhatsAppIcon className="w-5 h-5" />
                Chat on WhatsApp
              </a>
              <a href="tel:+916380166056" className="btn-secondary">
                <Phone className="w-4 h-4" />
                Call now
              </a>
            </div>
          </div>

          {/* Map */}
          <div className="lg:col-span-7 h-[360px] sm:h-[420px] lg:h-[560px] rounded-3xl overflow-hidden bg-slate-100">
            <iframe
              title="Mustafa Mobiles Shop Location"
              src={SHOP_GOOGLE_MAPS.embedUrl}
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen={false}
              loading="lazy"
              className="w-full h-full"
            ></iframe>
          </div>
        </div>
      </div>

      {/* Review form */}
      <section className="ruled grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5">
          <h2 className="section-title">Leave a review</h2>
          <p className="mt-2 text-navy-700 max-w-sm">
            Share your experience with our repair pickup, speed, and replacement quality.
          </p>
        </div>

        <div className="lg:col-span-7 min-w-0">
          {submitted ? (
            <div role="status" className="step-in flex items-start gap-3">
              <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0" />
              <div>
                <p className="text-xl font-bold text-navy-900">Thank you for your feedback</p>
                <p className="mt-1 text-navy-700">Your review has been saved to our community testimonials.</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              {reviewError && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{reviewError}</p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rv-name" className="field-label">Your name *</label>
                  <input
                    id="rv-name"
                    type="text"
                    maxLength={60}
                    required
                    autoComplete="name"
                    placeholder="e.g. Ramesh"
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    className="field"
                  />
                </div>
                <div>
                  <label htmlFor="rv-phone" className="field-label">Mobile number *</label>
                  <input
                    id="rv-phone"
                    type="tel"
                    maxLength={10}
                    required
                    autoComplete="tel-national"
                    placeholder="e.g. 9826012345"
                    value={reviewPhone}
                    onChange={(e) => setReviewPhone(e.target.value)}
                    className="field"
                  />
                </div>
              </div>

              <fieldset>
                <legend className="field-label">Star rating</legend>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`${star} star`}
                      aria-pressed={reviewRating === star}
                      className="w-11 h-11 flex items-center justify-center hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          reviewRating >= star ? "text-[#f79009] fill-[#f79009]" : "text-slate-300"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </fieldset>

              <div>
                <label htmlFor="rv-title" className="field-label">Review title</label>
                <input
                  id="rv-title"
                  type="text"
                  maxLength={100}
                  placeholder="e.g. Quick battery replacement and fair price"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  className="field"
                />
              </div>

              <div>
                <label htmlFor="rv-comment" className="field-label">Your feedback *</label>
                <textarea
                  maxLength={1000}
                  id="rv-comment"
                  rows={4}
                  required
                  placeholder="Tell us what you liked about our service..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="field py-3"
                />
              </div>

              <button type="submit" className="btn-secondary w-full sm:w-auto">
                Submit review
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
