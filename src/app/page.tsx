import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/utils";
import {
  HERO_TECHNICIAN_IMAGE,
  getServiceImage,
  SHOP_GOOGLE_MAPS,
} from "@/lib/images";
import {
  Wrench,
  ShoppingBag,
  Truck,
  ShieldCheck,
  Clock,
  MapPin,
  Star,
  CheckCircle2,
  ArrowRight,
  PhoneCall,
  Sparkles,
  ChevronRight,
  Shield,
  Zap,
  Phone,
  ExternalLink,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  // Fetch dynamic content from database
  const [services, featuredProducts, reviews, settings] = await Promise.all([
    prisma.serviceCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      take: 8,
    }),
    prisma.product.findMany({
      where: { isActive: true, isFeatured: true },
      take: 6,
      include: {
        category: true,
        images: { where: { isPrimary: true } },
      },
    }),
    prisma.review.findMany({
      where: { isApproved: true },
      take: 3,
      include: { customer: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.businessSettings.findFirst({ where: { id: "default" } }),
  ]);

  const shopAddress =
    settings?.address ||
    "No. 5, Maraimalai Adigal Street, Near PKM Sports, Subramaniyapuram, Sangillyandapuram, Tiruchirappalli, Tamil Nadu - 620020";
  const shopPhone = settings?.contactPhone || "+91 63801 66056";
  const maxRadius = settings?.maxServiceRadiusKm || 20;

  return (
    <div className="space-y-10 sm:space-y-16 lg:space-y-20 pb-16">
      {/* 1. HERO SECTION - 2-Column Design with Real Realistic Repair Photography */}
      <section className="relative overflow-hidden bg-white border-b border-slate-200/80 pt-10 pb-16 lg:pt-16 lg:pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Column: Headline, Description, Buttons, 3 Trust Indicators */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#eff4ff] border border-[#d1e0ff] text-[#155EEF] text-xs font-bold tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-[#F79009]" />
                <span>Premier Mobile Repair & Retail Partner</span>
              </div>

              {/* Exact Requested Headline */}
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-[#101828] leading-[1.12]">
                Your Mobile Deserves <br className="hidden sm:inline" />
                <span className="text-[#155EEF]">Expert Care.</span>
              </h1>

              {/* Exact Requested Description */}
              <p className="text-base sm:text-lg text-[#344054] max-w-2xl leading-relaxed">
                Professional mobile repairs, convenient doorstep pickup and delivery, and quality mobile accessories – all in one place.
              </p>

              {/* Exact Requested Buttons */}
              <div className="flex flex-col sm:flex-row items-center gap-3 pt-2 justify-center lg:justify-start">
                <Link
                  href="/book-service"
                  className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-base shadow-sm shadow-blue-500/20 transition-all flex items-center justify-center gap-2 active:scale-95 group"
                >
                  <Wrench className="w-4 h-4 text-white group-hover:rotate-12 transition-transform" />
                  <span>Book a Repair</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  href="/shop"
                  className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-[#101828] font-bold text-base border border-slate-300 transition-all flex items-center justify-center gap-2 active:scale-95"
                >
                  <ShoppingBag className="w-4 h-4 text-[#155EEF]" />
                  <span>Explore Products</span>
                </Link>
              </div>

              {/* Exactly 3 Trust Indicators */}
              <div className="pt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-100 text-left">
                {/* 1. Expert Mobile Service */}
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#f8fafc] border border-slate-200/80">
                  <div className="w-10 h-10 rounded-lg bg-[#eff4ff] text-[#155EEF] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#101828]">Expert Mobile Service</h4>
                    <p className="text-[11px] text-[#667085]">Certified Diagnostics</p>
                  </div>
                </div>

                {/* 2. Doorstep Pickup */}
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#f8fafc] border border-slate-200/80">
                  <div className="w-10 h-10 rounded-lg bg-[#edfcf2] text-[#12B76A] flex items-center justify-center shrink-0">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#101828]">Doorstep Pickup</h4>
                    <p className="text-[11px] text-[#667085]">Within {maxRadius} KM Radius</p>
                  </div>
                </div>

                {/* 3. Trusted Products */}
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#f8fafc] border border-slate-200/80">
                  <div className="w-10 h-10 rounded-lg bg-[#fef6ee] text-[#F79009] flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#101828]">Trusted Products</h4>
                    <p className="text-[11px] text-[#667085]">Warranty Guaranteed</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: High-quality realistic photo of technician repairing phone */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md rounded-3xl overflow-hidden border border-slate-200/90 shadow-xl bg-white group">
                {/* Real Photograph */}
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  <img
                    src={HERO_TECHNICIAN_IMAGE}
                    alt="Mustafa Mobile technician repairing smartphone at professional workbench"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#101828]/60 via-transparent to-transparent"></div>
                  
                  {/* Floating Status Pill */}
                  <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-bold text-[#101828] border border-slate-200 shadow-sm flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#12B76A] animate-pulse"></span>
                    <span>Live Workshop Desk</span>
                  </div>
                </div>

                {/* Bottom card content */}
                <div className="p-5 bg-white space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-[#101828]">
                        Precision Chip & Screen Repair
                      </h3>
                      <p className="text-xs text-[#667085]">
                        Tiruchirappalli Service Center
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#edfcf2] text-[#12B76A] font-bold text-xs">
                      Active
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100 text-[#344054]">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#155EEF]" />
                      <span>Same-Day Repairs</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#12B76A]" />
                      <span>Original OEM Parts</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SERVICE SECTION: "What Can We Fix Today?" with Real Photographs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eff4ff] text-[#155EEF] font-semibold text-xs mb-2">
              <Wrench className="w-3.5 h-3.5" />
              <span>Professional Repair Catalog</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-black text-[#101828] tracking-tight">
              What Can We Fix Today?
            </h2>
            <p className="text-sm sm:text-base text-[#667085] mt-1.5 max-w-xl">
              Select your repair requirement. We diagnose, quote, and service devices with verified precision.
            </p>
          </div>
          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#155EEF] hover:text-[#0040C1] mt-4 md:mt-0 group"
          >
            <span>View All Services</span>
            <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* 8 Main Service Cards with Real Repair Photography */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          {services.map((svc) => {
            const photoUrl = getServiceImage(svc.slug, svc.icon);
            return (
              <div
                key={svc.id}
                className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-lg hover:border-[#155EEF]/50 transition-all flex flex-col justify-between group"
              >
                <div>
                  {/* Service Photo */}
                  <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden bg-slate-100">
                    <img
                      src={photoUrl}
                      alt={svc.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-2 right-2 sm:top-3 sm:right-3 px-1.5 sm:px-2 py-0.5 rounded-md bg-white/95 backdrop-blur-sm text-[9px] sm:text-[10px] font-bold text-[#101828] shadow-xs">
                      {svc.estimatedTurnaround}
                    </span>
                  </div>

                  {/* Service Info */}
                  <div className="p-3 sm:p-5">
                    <h3 className="text-xs sm:text-base font-bold text-[#101828] group-hover:text-[#155EEF] transition-colors line-clamp-1 sm:line-clamp-none">
                      {svc.name}
                    </h3>
                    <p className="hidden sm:block text-xs text-[#667085] mt-2 line-clamp-2 leading-relaxed">
                      {svc.description}
                    </p>
                  </div>
                </div>

                {/* Card Action Link */}
                <div className="p-2.5 sm:px-5 sm:pb-5 sm:pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] sm:text-[11px] font-semibold text-[#12B76A] flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    <span className="hidden sm:inline">Available</span>
                    <span className="sm:hidden">Ready</span>
                  </span>
                  <Link
                    href={`/book-service?category=${svc.slug}`}
                    className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-[#155EEF] hover:underline"
                  >
                    <span>Book</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. HOW IT WORKS SECTION (Simple 4-Step Horizontal/Vertical Workflow) */}
      <section className="bg-[#f8fafc] border-y border-slate-200/80 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="px-3.5 py-1 rounded-full bg-white border border-slate-200 text-[#155EEF] text-xs font-bold uppercase tracking-wider shadow-xs">
              Simple 4-Step Process
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-[#101828] mt-3 tracking-tight">
              How It Works
            </h2>
            <p className="text-[#667085] text-sm sm:text-base mt-2">
              From booking to doorstep return delivery, our repair process is transparent and effortless.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {[
              {
                step: "01",
                title: "Choose Your Service",
                desc: "Select your mobile brand, model, and the issue you are experiencing.",
                icon: Wrench,
              },
              {
                step: "02",
                title: "Schedule a Pickup",
                desc: `Enter your address within ${maxRadius} KM and confirm with the nominal pickup fee.`,
                icon: Truck,
              },
              {
                step: "03",
                title: "We Inspect and Repair",
                desc: "We inspect your phone, send an itemized quotation, and fix it only upon your approval.",
                icon: ShieldCheck,
              },
              {
                step: "04",
                title: "Get Your Phone Delivered",
                desc: "Your repaired, tested, and sanitized phone is safely delivered back to your doorstep.",
                icon: CheckCircle2,
              },
            ].map((st) => (
              <div
                key={st.step}
                className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs hover:border-[#155EEF] transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3 sm:mb-4">
                    <span className="text-xl sm:text-2xl font-black font-mono text-[#155EEF]">
                      {st.step}
                    </span>
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#eff4ff] text-[#155EEF] flex items-center justify-center">
                      <st.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                  </div>
                  <h3 className="text-xs sm:text-base font-bold text-[#101828]">{st.title}</h3>
                  <p className="hidden sm:block text-xs text-[#667085] mt-2 leading-relaxed">
                    {st.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              href="/book-service"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-sm shadow-sm transition-all active:scale-95"
            >
              <Wrench className="w-4 h-4" />
              <span>Book Your Repair Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. WHY CHOOSE MUSTAFA MOBILES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="px-3.5 py-1 rounded-full bg-[#eff4ff] text-[#155EEF] text-xs font-bold uppercase tracking-wider">
            Trusted Partner
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-[#101828] mt-3 tracking-tight">
            Why Choose Mustafa Mobiles
          </h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-5">
          {[
            {
              title: "Convenient Pickup & Delivery",
              desc: `Doorstep service within ${maxRadius} KM of our shop. No traffic, no waiting in lines.`,
              icon: Truck,
              color: "text-[#155EEF] bg-[#eff4ff]",
            },
            {
              title: "Transparent Service Estimates",
              desc: "Clear spare parts & labour breakdown. You approve the quote before we repair.",
              icon: ShieldCheck,
              color: "text-[#12B76A] bg-[#edfcf2]",
            },
            {
              title: "Quality Spare Parts",
              desc: "Genuine OEM screens, long-life batteries, and IC components with warranty.",
              icon: Wrench,
              color: "text-[#F79009] bg-[#fef6ee]",
            },
            {
              title: "Secure Online Payments",
              desc: "Official UPI (Google Pay, PhonePe) & banking settlement directly to our merchant account.",
              icon: Zap,
              color: "text-[#2970FF] bg-[#eff4ff]",
            },
            {
              title: "Personal Attention",
              desc: "Single master technician handles inspection, repair, and customer updates personally.",
              icon: Phone,
              color: "text-[#101828] bg-slate-100",
            },
          ].map((item, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl p-3.5 sm:p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow"
            >
              <div className="space-y-2 sm:space-y-3">
                <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl ${item.color} flex items-center justify-center font-bold`}>
                  <item.icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-[#101828]">{item.title}</h3>
                <p className="hidden sm:block text-xs text-[#667085] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. FEATURED PRODUCTS (Clean E-Commerce Grid) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#edfcf2] text-[#12B76A] font-semibold text-xs mb-2">
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Smartphones & Mobile Accessories</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-black text-[#101828] tracking-tight">
              Featured Products
            </h2>
            <p className="text-sm sm:text-base text-[#667085] mt-1.5 max-w-xl">
              100% genuine brand smartphones, fast chargers, earphones, and protective accessories.
            </p>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#155EEF] hover:text-[#0040C1] mt-4 md:mt-0 group"
          >
            <span>Explore Store</span>
            <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
          {featuredProducts.map((p) => {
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
      </section>

      {/* 6. SERVICE AREA & GOOGLE MAPS STORE SHOWCASE SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-10 lg:p-12 relative overflow-hidden space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Coverage Explanation */}
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#eff4ff] text-[#155EEF] text-xs font-bold uppercase tracking-wider">
                <Truck className="w-3.5 h-3.5" />
                <span>Doorstep Pickup Fleet & Storefront</span>
              </div>

              {/* Exact Requested Headline */}
              <h2 className="text-2xl sm:text-4xl font-black text-[#101828] tracking-tight">
                Doorstep Service Within {maxRadius} KM
              </h2>

              <p className="text-sm text-[#344054] leading-relaxed">
                We provide doorstep mobile phone pickup and delivery across Tiruchirappalli (Trichy) and surrounding locations within a {maxRadius} KM driving distance from our shop.
              </p>

              <div className="p-4 rounded-2xl bg-[#f8fafc] border border-slate-200 space-y-2 text-xs text-[#344054]">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#12B76A] shrink-0" />
                  <span><strong>Within {maxRadius} KM:</strong> Full doorstep device pickup, inspection report, repair approval, and return delivery.</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#155EEF] shrink-0" />
                  <span><strong>Beyond {maxRadius} KM:</strong> Customers are warmly invited to visit our shop in Subramaniyapuram, Trichy.</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  href="/book-service"
                  className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2 active:scale-95 text-center"
                >
                  <Wrench className="w-4 h-4 shrink-0" />
                  <span>Check Your Service Availability</span>
                </Link>

                <a
                  href={SHOP_GOOGLE_MAPS.shareUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full sm:w-auto px-6 py-3 rounded-xl bg-white hover:bg-slate-50 text-[#101828] font-bold text-sm border border-slate-300 transition-all flex items-center justify-center gap-2 shadow-xs active:scale-95 text-center"
                >
                  <MapPin className="w-4 h-4 text-red-500 shrink-0" />
                  <span>Visit Our Shop</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#667085] shrink-0" />
                </a>

                <a
                  href="tel:+916380166056"
                  className="w-full sm:w-auto px-5 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-sm flex items-center justify-center gap-2 transition-colors text-center"
                >
                  <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>+91 63801 66056</span>
                </a>
              </div>
            </div>

            {/* Right Map Preview */}
            <div className="lg:col-span-5 h-72 sm:h-80 rounded-2xl overflow-hidden border border-slate-200 shadow-inner relative bg-slate-100">
              <iframe
                title="Mustafa Mobile Shop Location"
                src={SHOP_GOOGLE_MAPS.embedUrl}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen={false}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-full"
              ></iframe>
              <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-lg text-xs font-semibold text-[#101828] border border-slate-200 shadow-sm flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#12B76A]"></span>
                <span>Mustafa Mobiles Center (20 KM Hub)</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. CUSTOMER REVIEWS */}
      {reviews.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="px-3 py-1 rounded-full bg-[#fef6ee] text-[#F79009] text-xs font-bold uppercase tracking-wider">
              Verified Feedback
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#101828] mt-2 tracking-tight">
              What Customers Say
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 text-[#F79009] mb-3">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= (rev.rating || 5)
                            ? "fill-current text-[#F79009]"
                            : "text-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                  <h4 className="text-sm font-bold text-[#101828]">
                    "{rev.title || "Quick & Professional Service"}"
                  </h4>
                  <p className="text-xs text-[#667085] mt-2 leading-relaxed">
                    {rev.comment}
                  </p>
                </div>

                <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-bold text-[#101828]">{rev.customer.name}</span>
                  <span className="text-[#12B76A] font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verified
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
