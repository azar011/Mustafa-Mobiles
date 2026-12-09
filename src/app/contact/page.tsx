"use client";

import React, { useState } from "react";
import { SHOP_GOOGLE_MAPS } from "@/lib/images";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  ExternalLink,
  Star,
  Send,
  CheckCircle2,
  ShieldCheck,
  Navigation,
} from "lucide-react";

export default function ContactPage() {
  const [reviewName, setReviewName] = useState("");
  const [reviewPhone, setReviewPhone] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewName || !reviewPhone || !reviewComment) return;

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
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="px-3.5 py-1 rounded-full bg-blue-50 text-[#155EEF] font-bold text-xs uppercase tracking-wider border border-blue-100">
          Mustafa Mobiles Service Center
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
          Visit or Contact Us
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Professional smartphone diagnostics, genuine part replacements, doorstep pickup, and mobile accessories in Tiruchirappalli.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Contact Info Card */}
        <div className="lg:col-span-5 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-lg font-black text-slate-900">Store Information</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200">
              Open 9:30 AM - 10:00 PM
            </span>
          </div>

          <div className="space-y-4 text-xs text-slate-600">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0 mt-0.5 border border-red-100">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-slate-900 text-sm">Mustafa Mobiles</p>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  No. 5, Maraimalai Adigal Street, Near PKM Sports, Subramaniyapuram, Sangillyandapuram, Tiruchirappalli, Tamil Nadu - 620020
                </p>
                <a
                  href="https://maps.app.goo.gl/b7Yb9sz7X8rMwiSX6"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#155EEF] hover:underline mt-2"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Get Driving Directions on Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-slate-900">Direct Technician Helpline</p>
                <a href="tel:+916380166056" className="text-xs text-[#155EEF] font-bold hover:underline">
                  +91 63801 66056
                </a>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-slate-900">Email Inquiries</p>
                <a href="mailto:support@mustafamobile.com" className="text-xs text-slate-600 hover:underline">
                  support@mustafamobile.com
                </a>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-slate-900">Working Hours</p>
                <p className="text-xs text-slate-600">Monday - Saturday: 9:30 AM - 10:00 PM | Sunday: Closed</p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-col gap-2.5">
            <a
              href="https://wa.me/916380166056"
              target="_blank"
              rel="noreferrer"
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs text-center flex items-center justify-center gap-2 shadow-xs transition-colors"
            >
              <WhatsAppIcon className="w-4 h-4" />
              <span>Chat with Technician on WhatsApp</span>
            </a>

            <a
              href="tel:+916380166056"
              className="w-full py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 font-bold text-xs text-center flex items-center justify-center gap-2 transition-colors"
            >
              <Phone className="w-4 h-4 text-[#155EEF]" />
              <span>Call +91 63801 66056</span>
            </a>
          </div>
        </div>

        {/* Embedded Interactive Map */}
        <div className="lg:col-span-7 h-[420px] rounded-3xl overflow-hidden border border-slate-200 shadow-xs relative bg-slate-100">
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
          <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-xl text-xs font-semibold text-[#101828] border border-slate-200 shadow-sm flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#12B76A]"></span>
            <span>Mustafa Mobiles, Subramaniyapuram, Trichy</span>
          </div>
        </div>
      </div>

      {/* Customer Review Submission Form */}
      <div className="max-w-2xl mx-auto bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="text-center space-y-1">
          <h3 className="text-xl font-black text-slate-900">Leave a Customer Review</h3>
          <p className="text-xs text-slate-500">
            Share your experience with our repair pickup, speed, and replacement quality.
          </p>
        </div>

        {submitted ? (
          <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl text-center text-xs text-emerald-800 space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
            <p className="font-bold text-sm">Thank you for your valuable feedback!</p>
            <p className="text-emerald-700">Your review has been saved to our community testimonials.</p>
          </div>
        ) : (
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Your Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh"
                  value={reviewName}
                  onChange={(e) => setReviewName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#155EEF] shadow-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  maxLength={10}
                  required
                  placeholder="e.g. 9826012345"
                  value={reviewPhone}
                  onChange={(e) => setReviewPhone(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#155EEF] shadow-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Star Rating</label>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="p-1 hover:scale-110 transition-transform"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        reviewRating >= star ? "text-amber-400 fill-amber-400" : "text-slate-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Review Title</label>
              <input
                type="text"
                placeholder="e.g. Quick battery replacement and fair price"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#155EEF] shadow-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Feedback Comments *</label>
              <textarea
                rows={3}
                required
                placeholder="Tell us what you liked about our service..."
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#155EEF] shadow-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-[#155EEF] hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit Review</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
