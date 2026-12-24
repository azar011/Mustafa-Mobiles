"use client";

import { motion, MotionConfig } from "motion/react";

// Every page change eases in. Opacity only, so fixed and sticky elements keep working.
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }}>
        {children}
      </motion.div>
    </MotionConfig>
  );
}
