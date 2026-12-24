"use client";

import { useRef } from "react";
import { motion, useScroll, useSpring, useTransform, useReducedMotion } from "motion/react";
import { Bike } from "lucide-react";

/** The four steps on a route that fills as you scroll, with the pickup bike riding it. */
export function PickupRoute({ steps }: { steps: { title: string; desc: string }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 60%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 22 });
  const top = useTransform(progress, [0, 1], ["0%", "100%"]);

  return (
    <div ref={ref} className="relative pl-14 sm:pl-20">
      <div className="absolute left-5 sm:left-7 top-1 bottom-1 border-l-2 border-dashed border-white/25" />
      <motion.div
        className="absolute left-5 sm:left-7 top-1 bottom-1 w-0.5 bg-[#fdb022] origin-top"
        style={{ scaleY: reduced ? 1 : progress }}
      />
      {!reduced && (
        <motion.span
          aria-hidden
          className="absolute left-0 sm:left-2 -mt-5 w-10 h-10 rounded-full bg-[#fdb022] text-navy-950 flex items-center justify-center shadow-lg"
          style={{ top }}
        >
          <Bike className="w-5 h-5" />
        </motion.span>
      )}

      <ol className="space-y-12 sm:space-y-16">
        {steps.map((s, i) => (
          <motion.li
            key={s.title}
            initial={reduced ? false : { opacity: 0.6, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ margin: "-25% 0px -25% 0px", once: true }}
          >
            <h3 className="text-xl sm:text-2xl font-bold text-white">
              <span className="tabular text-[#fdb022] mr-3">{i + 1}</span>
              {s.title}
            </h3>
            <p className="mt-2 text-slate-300 max-w-md leading-relaxed">{s.desc}</p>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}
