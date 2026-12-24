import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-[60vh] max-w-xl mx-auto px-4 flex flex-col items-start justify-center gap-4">
      <h1 className="text-4xl font-extrabold text-navy-900">We could not find that page</h1>
      <p className="text-navy-700">The link may be old, or the item may be sold out.</p>
      <div className="flex gap-3 flex-wrap">
        <Link href="/" className="min-h-12 px-8 rounded-full bg-primary text-white font-semibold inline-flex items-center">
          Go home
        </Link>
        <Link href="/shop" className="min-h-12 px-8 rounded-full border-2 border-navy-900 text-navy-900 font-semibold inline-flex items-center">
          Open the shop
        </Link>
      </div>
    </div>
  );
}
