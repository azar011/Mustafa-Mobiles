import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/utils";
import { getServiceImage } from "@/lib/images";
import {
  Wrench,
  Clock,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Truck,
  Sparkles,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  const [services, settings] = await Promise.all([
    prisma.serviceCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.businessSettings.findFirst({ where: { id: "default" } }),
  ]);

  const maxRadius = settings?.maxServiceRadiusKm || 20;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12 space-y-8 sm:space-y-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-2 sm:space-y-3">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eff4ff] text-[#155EEF] font-bold text-xs uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          Complete Mobile Care
        </span>
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-[#101828] tracking-tight">
          Mobile Repair & Diagnostic Services
        </h1>
        <p className="text-xs sm:text-base text-[#667085] leading-relaxed max-w-2xl mx-auto">
          Certified chip-level repairs, original component replacements, and comprehensive device revival. Doorstep pickup and return delivery available within {maxRadius} KM of our shop.
        </p>
      </div>

      {/* Services Grid with Real Photographs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {services.map((svc) => {
          const photoUrl = getServiceImage(svc.slug, svc.icon);
          return (
            <div
              key={svc.id}
              className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-lg hover:border-[#155EEF]/50 transition-all flex flex-col justify-between group"
            >
              <div>
                {/* Real Photography Header */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                  <img
                    src={photoUrl}
                    alt={svc.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 px-2 py-0.5 rounded-md bg-white/95 backdrop-blur-sm text-[10px] font-bold text-[#101828] shadow-xs">
                    {svc.estimatedTurnaround}
                  </span>
                </div>

                {/* Details */}
                <div className="p-4 sm:p-5">
                  <h3 className="text-sm sm:text-base font-bold text-[#101828] group-hover:text-[#155EEF] transition-colors">
                    {svc.name}
                  </h3>
                  <p className="text-xs text-[#667085] mt-1.5 sm:mt-2 line-clamp-2 sm:line-clamp-3 leading-relaxed">
                    {svc.description}
                  </p>
                </div>
              </div>

              {/* Action and pricing info */}
              <div className="p-4 sm:p-5 pt-2.5 sm:pt-3 border-t border-slate-100 space-y-2.5 sm:space-y-3">
                <div className="flex items-center justify-between text-xs text-[#667085]">
                  <span className="flex items-center gap-1 font-medium">
                    <Clock className="w-3.5 h-3.5 text-[#155EEF]" />
                    {svc.estimatedTurnaround}
                  </span>
                  <span className="font-bold text-[#101828]">
                    {svc.baseInspectionFee > 0
                      ? `Fee: ${formatINR(svc.baseInspectionFee)}`
                      : "Free Inspection"}
                  </span>
                </div>

                <Link
                  href={`/book-service?category=${svc.slug}`}
                  className="w-full py-2.5 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs text-center flex items-center justify-center gap-1.5 transition-colors shadow-xs active:scale-95"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Book This Service</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Reassurance Banner */}
      <div className="bg-[#101828] text-white rounded-3xl p-8 sm:p-10 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
        <div className="space-y-2 max-w-xl text-center md:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white text-xs font-semibold">
            <Truck className="w-3.5 h-3.5 text-[#12B76A]" />
            <span>Doorstep Pickup & Delivery</span>
          </div>
          <h3 className="text-2xl font-black text-white">Have an uncommon smartphone problem?</h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Our master technician handles logic board IC replacements, water damage recovery, and micro-soldering. Book a comprehensive inspection today.
          </p>
        </div>
        <Link
          href="/book-service"
          className="px-6 py-3.5 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-sm shadow-sm transition-all shrink-0 active:scale-95 flex items-center gap-2"
        >
          <Wrench className="w-4 h-4" />
          <span>Book Custom Diagnosis</span>
        </Link>
      </div>
    </div>
  );
}
