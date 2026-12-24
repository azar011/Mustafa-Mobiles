"use client";

import { motion, MotionConfig } from "motion/react";
import { WordsIn } from "@/components/motion/Reveal";

/** Page title with a solder trace that draws itself underneath. */
export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="text-left">
      <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-navy-900 leading-[1.02]">
        <WordsIn text={title} />
      </h1>
      <MotionConfig reducedMotion="user">
        <svg viewBox="0 0 240 24" className="mt-3 w-48 sm:w-60 h-6 text-primary" fill="none" aria-hidden>
          <motion.path
            d="M2 12h60l12-9h54l12 18h40l10-9h40"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.1, delay: 0.3, ease: "easeInOut" }}
          />
          <motion.circle
            cx="232"
            cy="12"
            r="6"
            fill="#fdb022"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", delay: 1.35 }}
          />
        </svg>
      </MotionConfig>
      {children && <p className="mt-3 text-base sm:text-lg text-navy-700 max-w-2xl leading-relaxed">{children}</p>}
    </header>
  );
}
