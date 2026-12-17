"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { motionTokens } from "@/lib/motion";

export function StartCountdown({
  remaining,
  totalSeconds,
}: {
  remaining: number | null;
  totalSeconds: number;
}) {
  const reducedMotion = useReducedMotion();
  const label =
    remaining === null
      ? String(totalSeconds)
      : remaining <= 0
        ? "GO"
        : String(Math.max(1, Math.ceil(remaining / 1000)));

  return (
    <div className="play-countdown" role="timer" aria-live="assertive" aria-atomic="true">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={label}
          className="play-countdown-value"
          initial={reducedMotion ? false : { scale: 0.72, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { scale: 1.35, opacity: 0 }}
          transition={{ duration: motionTokens.base, ease: motionTokens.ease }}
        >
          {label}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}