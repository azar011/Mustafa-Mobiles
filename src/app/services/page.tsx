import { PageHeader } from "@/components/PageHeader";
import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/utils";
import { getServiceImage } from "@/lib/images";
import { Reveal } from "@/components/motion/Reveal";
import { ArrowRight } from "lucide-react";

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
    <div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
        <PageHeader title="Phone repairs we do">
          Screen, battery, charging, board and software repairs. We pick up and return within {maxRadius} KM of the shop.
        </PageHeader>

        <ul className="border-t-2 border-navy-900">
          {services.map((svc) => (
            <li key={svc.id} className="border-b border-slate-200">
              <Reveal>
                <Link
                  href={`/book-service?category=${svc.slug}`}
                  className="group grid grid-cols-[5rem_1fr] sm:grid-cols-[11rem_1fr] lg:grid-cols-[14rem_1fr_15rem] gap-x-4 sm:gap-x-8 gap-y-3 py-6 sm:py-8 items-start"
                >
                  <div className="aspect-square sm:aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100 lg:row-span-1">
                    <img
                      src={getServiceImage(svc.slug, svc.icon)}
                      alt=""
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  </div>

                  <div className="min-w-0">
                    <h2 className="text-xl sm:text-3xl font-extrabold text-navy-900 group-hover:text-primary transition-colors">
                      {svc.name}
                    </h2>
                    <p className="mt-2 text-sm sm:text-base text-navy-700 max-w-xl leading-relaxed">{svc.description}</p>
                  </div>

                  <div className="col-span-2 sm:col-span-1 sm:col-start-2 lg:col-start-3 flex flex-wrap lg:flex-col items-center lg:items-end justify-between lg:justify-start gap-x-4 gap-y-2 lg:text-right">
                    <p className="tabular text-sm text-slate-600">
                      <span className="block text-base font-bold text-navy-900">
                        {svc.baseInspectionFee > 0
                          ? `Fee: ${formatINR(svc.baseInspectionFee)}`
                          : "Free inspection"}
                      </span>
                      {svc.estimatedTurnaround}
                    </p>
                    <span className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary-700 group-hover:underline">
                      Book this service
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>

      <section className="bg-navy-950 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-2xl">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white">Have an uncommon smartphone problem?</h2>
            <p className="mt-4 text-slate-300 leading-relaxed">
              Our master technician handles logic board IC replacements, water damage recovery, and micro-soldering. Book
              a comprehensive inspection today.
            </p>
          </div>
          <Link href="/book-service" className="btn-primary shrink-0 !min-h-14 !px-8">
            Book custom diagnosis
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
