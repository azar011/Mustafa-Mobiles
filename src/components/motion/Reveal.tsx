"use client";

import { motion, MotionConfig } from "motion/react";

/** Rises into place the first time it is seen. */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className={className}
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ type: "spring", stiffness: 120, damping: 20, delay }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}

/** Headline that arrives word by word. */
export function WordsIn({ text, className }: { text: string; className?: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <span className={className}>
        {text.split(" ").map((word, i) => (
          <motion.span
            key={`${word}-${i}`}
            className="inline-block mr-[0.25em]"
            initial={{ opacity: 0, y: "0.6em", rotate: 3 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ type: "spring", stiffness: 140, damping: 16, delay: 0.08 * i }}
          >
            {word}
          </motion.span>
        ))}
      </span>
    </MotionConfig>
  );
}
