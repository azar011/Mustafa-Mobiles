"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, AnimatePresence, MotionConfig } from "motion/react";
import { ArrowRight } from "lucide-react";

const PARTS = [
  { id: "screen", name: "Display", note: "Cracked or dead screen", slug: "display-replacement" },
  { id: "battery", name: "Battery", note: "Drains fast or swollen", slug: "battery-replacement" },
  { id: "board", name: "Charging & board", note: "Will not charge or switch on", slug: "charging-problem" },
] as const;

type PartId = (typeof PARTS)[number]["id"];

// How far each layer travels when the phone opens up
const OFFSET: Record<PartId, { x: number; y: number }> = {
  screen: { x: -74, y: -34 },
  battery: { x: 0, y: 0 },
  board: { x: 74, y: 34 },
};

export function ExplodedPhone() {
  const [active, setActive] = useState<PartId>("screen");
  const current = PARTS.find((p) => p.id === active)!;

  const layer = (id: PartId) => ({
    initial: { x: 0, y: 0, opacity: 0 },
    animate: { x: OFFSET[id].x, y: OFFSET[id].y - (active === id ? 16 : 0), opacity: active === id ? 1 : 0.55 },
    transition: { type: "spring" as const, stiffness: 90, damping: 14, delay: 0.1 },
    onMouseEnter: () => setActive(id),
    onClick: () => setActive(id),
    style: { cursor: "pointer" },
  });

  return (
    <MotionConfig reducedMotion="user">
      <div className="w-full max-w-md mx-auto">
        <motion.svg
          viewBox="0 -28 400 450"
          className="w-full h-auto"
          role="img"
          aria-label="A phone opened into its display, battery and main board"
        >
          {/* main board */}
          <motion.g {...layer("board")}>
            <rect x="112" y="36" width="176" height="340" rx="28" fill="#0f5132" />
            <path d="M136 90h60v44h56M136 170h34v62h80M150 300h100M210 90h52v96M150 268v-22h40" stroke="#4ade80" strokeWidth="3" fill="none" strokeLinecap="round" />
            <motion.path
              d="M136 90h60v44h56M136 170h34v62h80M150 300h100"
              stroke="#fef08a"
              strokeWidth="3"
              fill="none"
              strokeLinecap="round"
              strokeDasharray="14 240"
              animate={{ strokeDashoffset: [254, 0] }}
              transition={{ duration: 2.4, ease: "linear", repeat: Infinity }}
            />
            <rect x="170" y="140" width="62" height="62" rx="8" fill="#111827" />
            <rect x="146" y="318" width="108" height="30" rx="8" fill="#d4a72c" />
          </motion.g>

          {/* battery */}
          <motion.g {...layer("battery")}>
            <rect x="112" y="36" width="176" height="340" rx="28" fill="#1f2937" />
            <rect x="134" y="92" width="132" height="244" rx="14" fill="#374151" />
            <rect x="178" y="76" width="44" height="16" rx="4" fill="#d4a72c" />
            <motion.rect
              x="146"
              width="108"
              rx="8"
              fill="#22c55e"
              initial={{ y: 312, height: 12 }}
              animate={{ y: [312, 104, 104], height: [12, 220, 220] }}
              transition={{ duration: 3.2, times: [0, 0.8, 1], repeat: Infinity }}
            />
            <path d="M212 176l-30 46h20l-12 40 34-52h-20z" fill="#fff" />
          </motion.g>

          {/* display */}
          <motion.g {...layer("screen")}>
            <rect x="112" y="36" width="176" height="340" rx="28" fill="#111827" />
            <rect x="121" y="45" width="158" height="322" rx="21" fill="#155eef" />
            <rect x="172" y="54" width="56" height="14" rx="7" fill="#111827" />
            <path d="M121 250c40-30 90 20 158-24v120a21 21 0 01-21 21H142a21 21 0 01-21-21z" fill="#0b3bb3" />
            <motion.path
              d="M150 80l34 74-22 20 40 46-12 30 30 60M184 154l48-24M202 220l52 14"
              stroke="#fff"
              strokeWidth="2.5"
              fill="none"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: [0, 1, 1, 0] }}
              transition={{ duration: 5, times: [0, 0.25, 0.75, 1], repeat: Infinity, repeatDelay: 1 }}
            />
          </motion.g>
        </motion.svg>

        <div className="flex gap-2 justify-center flex-wrap" role="group" aria-label="Choose a part">
          {PARTS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setActive(p.id)}
              aria-pressed={active === p.id}
              className={`min-h-11 px-4 rounded-full text-sm font-semibold transition-colors ${
                active === p.id ? "bg-navy-900 text-white" : "bg-white text-navy-700 border border-slate-300 hover:border-navy-900"
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mt-3 text-center"
          >
            <Link
              href={`/book-service?category=${current.slug}`}
              className="inline-flex items-center gap-2 min-h-11 text-sm font-semibold text-primary-700 hover:underline"
            >
              {current.note}? Book this repair <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
