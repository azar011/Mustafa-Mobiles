"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-[60vh] max-w-xl mx-auto px-4 flex flex-col items-start justify-center gap-4">
      <h1 className="text-4xl font-extrabold text-navy-900">This page did not load</h1>
      <p className="text-navy-700">Check your internet connection and try again.</p>
      <button
        type="button"
        onClick={reset}
        className="min-h-12 px-8 rounded-full bg-primary hover:bg-primary-700 text-white font-semibold"
      >
        Try again
      </button>
    </div>
  );
}
