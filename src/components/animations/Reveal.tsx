"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

import { CHAOS_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  distance?: number;
  amount?: number;
};

export function Reveal({
  children,
  className,
  delay = 0,
  distance = 28,
  amount = 0.25,
}: RevealProps) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      data-reveal
      className={cn(className)}
      initial={reduce ? false : { opacity: 0, y: distance }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.7, delay, ease: CHAOS_EASE }}
    >
      {children}
    </motion.div>
  );
}
