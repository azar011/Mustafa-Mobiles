import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/utils";
import { getServiceImage, getProductImage, SHOP_GOOGLE_MAPS } from "@/lib/images";
import { Reveal, WordsIn } from "@/components/motion/Reveal";
import { SafeImg } from "@/components/SafeImg";
import { ExplodedPhone } from "@/components/motion/ExplodedPhone";
import { PickupRoute } from "@/components/motion/PickupRoute";
import { ArrowRight, ArrowUpRight, Phone, MapPin, Star } from "lucide-react";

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

  const brands = ["Apple", "Samsung", "OnePlus", "Xiaomi", "vivo", "OPPO", "realme", "Motorola", "Nothing", "iQOO"];
  const tel = shopPhone.replace(/[^+\d]/g, "");
  const [lead, ...restServices] = services;

  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16 grid lg:grid-cols-2 gap-10 items-center lg:min-h-[640px]">
          <div>
            <h1 className="text-5xl sm:text-6xl xl:text-7xl font-extrabold text-navy-900 leading-[0.98]">
              <WordsIn text="Broken phone?" />
              <br />
              <WordsIn text="We come and get it." className="text-primary" />
            </h1>
            <Reveal delay={0.35}>
              <p className="mt-6 text-lg text-navy-700 max-w-lg leading-relaxed">
                Mobile repair in Trichy with doorstep pickup within {maxRadius} KM. You see the price first, and
                we repair only after you say yes.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Link
                  href="/book-service"
                  className="group min-h-14 px-8 rounded-full bg-primary hover:bg-primary-700 text-white font-semibold text-base flex items-center justify-center gap-3 transition-all hover:-translate-y-0.5 active:translate-y-0"
                >
                  Book a pickup
                  <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                </Link>
                <a
                  href={`tel:${tel}`}
                  className="min-h-14 px-8 rounded-full border-2 border-navy-900 text-navy-900 font-semibold flex items-center justify-center gap-3 hover:bg-navy-900 hover:text-white transition-colors"
                >
                  <Phone className="w-5 h-5" />
                  <span className="tabular">{shopPhone}</span>
                </a>
              </div>
            </Reveal>
          </div>
          <ExplodedPhone />
        </div>
      </section>

      {/* Brands */}
      <div className="marquee-wrap overflow-hidden border-y border-slate-200 py-5" aria-label="Phone brands we repair">
        <div className="marquee flex w-max">
          {[...brands, ...brands].map((b, i) => (
            <span key={i} aria-hidden={i >= brands.length} className="px-8 font-display text-2xl font-bold text-slate-500">
              {b}
            </span>
          ))}
        </div>
      </div>

      {/* Repairs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <h2 className="text-4xl sm:text-5xl font-extrabold text-navy-900">What is wrong with it?</h2>
          <Link href="/services" className="min-h-11 inline-flex items-center gap-2 font-semibold text-primary-700 hover:underline">
            All repair services <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid lg:grid-cols-2 gap-10">
          {lead && (
            <Reveal className="lg:sticky lg:top-28 self-start">
              <Link href={`/book-service?category=${lead.slug}`} className="group block">
                <div className="aspect-[4/3] overflow-hidden rounded-3xl bg-slate-100">
                  <img
                    src={getServiceImage(lead.slug, lead.icon)}
                    alt={lead.name}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <h3 className="mt-5 text-2xl font-bold text-navy-900">{lead.name}</h3>
                <p className="mt-1 text-navy-700 max-w-lg">{lead.description}</p>
              </Link>
            </Reveal>
          )}
          <ul className="border-t border-slate-200">
            {restServices.map((svc, i) => (
              <li key={svc.id} className="border-b border-slate-200">
                <Reveal delay={i * 0.04}>
                  <Link href={`/book-service?category=${svc.slug}`} className="group flex items-center gap-4 py-4">
                    <img
                      src={getServiceImage(svc.slug, svc.icon)}
                      alt=""
                      loading="lazy"
                      className="w-16 h-16 rounded-2xl object-cover shrink-0 transition-transform duration-300 group-hover:rotate-[-4deg] group-hover:scale-110"
                    />
                    <span className="flex-1 min-w-0">
                      <span className="block font-display text-lg sm:text-xl font-bold text-navy-900 group-hover:text-primary transition-colors">
                        {svc.name}
                      </span>
                      <span className="block text-sm text-slate-600 tabular">{svc.estimatedTurnaround}</span>
                    </span>
                    <ArrowUpRight className="w-6 h-6 text-slate-400 transition-all group-hover:text-primary group-hover:translate-x-1 group-hover:-translate-y-1" />
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Pickup route */}
      <section className="bg-navy-950 py-16 lg:py-24 overflow-x-clip">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12">
          <div className="lg:sticky lg:top-28 self-start">
            <h2 className="text-4xl sm:text-5xl font-extrabold text-white">Door to bench, and back again</h2>
            <p className="mt-4 text-slate-300 max-w-md leading-relaxed">
              One technician inspects, repairs and updates you, from the pickup to the return.
            </p>
          </div>
          <PickupRoute
            steps={[
              { title: "Tell us the problem", desc: "Pick your brand and what is wrong. It takes a minute." },
              { title: "We pick it up", desc: `We call to confirm, then collect the phone from your door within ${maxRadius} KM.` },
              { title: "You approve the price", desc: "After inspection you get the parts and labour split. No yes, no repair." },
              { title: "It comes home", desc: "We test it and deliver it back to you." },
            ]}
          />
        </div>
      </section>

      {/* Products */}
      {featuredProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <h2 className="text-4xl sm:text-5xl font-extrabold text-navy-900">Phones and accessories</h2>
            <Link href="/shop" className="min-h-11 inline-flex items-center gap-2 font-semibold text-primary-700 hover:underline">
              Open the shop <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-8">
            {featuredProducts.map((p, i) => (
              <Reveal key={p.id} delay={(i % 3) * 0.08} className="min-w-0">
                <Link href={`/shop/${p.slug}`} className="group block">
                  <div className="aspect-square rounded-3xl bg-slate-100 overflow-hidden">
                    <SafeImg
                      src={p.images[0]?.url || getProductImage(p.category.slug)}
                      fallback={getProductImage("smartphones")}
                      alt={p.name}
                      loading="lazy"
                      className="w-full h-full object-contain p-4 mix-blend-multiply transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-2"
                    />
                  </div>
                  <h3 className="mt-4 text-sm sm:text-base font-semibold text-navy-900 line-clamp-2">{p.name}</h3>
                  <p className="mt-1 tabular flex flex-wrap items-baseline gap-x-2">
                    <span className="text-base sm:text-lg font-bold text-navy-900">{formatINR(p.sellingPrice)}</span>
                    {p.originalPrice > p.sellingPrice && (
                      <span className="text-sm text-slate-500 line-through">{formatINR(p.originalPrice)}</span>
                    )}
                  </p>
                  {p.stock <= 0 && <p className="text-sm font-semibold text-red-700">Out of stock</p>}
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Coverage */}
      <section className="bg-primary text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <h2 className="text-4xl sm:text-5xl font-extrabold">Within {maxRadius} KM of our shop, we come to you</h2>
            <p className="mt-5 text-lg text-white max-w-lg">Further away? Walk in. We are in Subramaniyapuram.</p>
            <p className="mt-3 text-sm text-white max-w-lg">{shopAddress}</p>
            <a
              href={SHOP_GOOGLE_MAPS.shareUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-8 inline-flex items-center gap-3 min-h-14 px-8 rounded-full bg-white text-primary-700 font-semibold hover:-translate-y-0.5 transition-transform"
            >
              <MapPin className="w-5 h-5" /> Get directions
            </a>
          </div>
          <svg viewBox="0 0 400 400" className="w-full max-w-sm mx-auto" aria-hidden>
            <circle cx="200" cy="200" r="180" fill="none" stroke="#fff" strokeOpacity="0.35" strokeDasharray="4 8" />
            <circle cx="200" cy="200" r="110" fill="none" stroke="#fff" strokeOpacity="0.2" />
            {[0, 1.33, 2.66].map((d) => (
              <circle key={d} className="radar-ring" style={{ animationDelay: `${d}s` }} cx="200" cy="200" r="180" fill="#fff" fillOpacity="0.14" stroke="#fff" />
            ))}
            <circle cx="200" cy="200" r="16" fill="#fdb022" />
            <text x="200" y="242" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="650">Shop</text>
            <text x="200" y="40" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="650">{maxRadius} KM</text>
          </svg>
        </div>
      </section>

      {/* Reviews */}
      {reviews.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <h2 className="text-4xl sm:text-5xl font-extrabold text-navy-900 mb-10">From customers</h2>
          <div className="grid md:grid-cols-3 gap-10">
            {reviews.map((rev, i) => (
              <Reveal key={rev.id} delay={i * 0.1}>
                <figure className="border-t-2 border-navy-900 pt-5">
                  <div className="flex gap-1 text-[#f79009]" role="img" aria-label={`${rev.rating} out of 5 stars`}>
                    {Array.from({ length: rev.rating }).map((_, n) => (
                      <Star key={n} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <blockquote className="mt-4 text-lg text-navy-900 leading-relaxed">{rev.comment}</blockquote>
                  <figcaption className="mt-3 text-sm font-semibold text-slate-600">{rev.customer.name}</figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
