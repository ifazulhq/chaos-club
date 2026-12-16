"use client";

import { MotionConfig, motion } from "motion/react";
import type { ReactNode } from "react";

import { CHAOS_EASE } from "@/lib/motion";

export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, ease: CHAOS_EASE }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}
