"use client";

import { motion } from "motion/react";

import { CHAOS_EASE } from "@/lib/motion";

export type BurstItem = {
  id: number;
  x: number;
  y: number;
  tone: string;
  particleCount: number;
};

const ANGLES = [0, 45, 90, 135, 180, 225, 270, 315] as const;

export function TrailBurst({ burst }: { burst: BurstItem }) {
  return (
    <div
      className="trail-burst"
      style={{ transform: `translate3d(${burst.x}px, ${burst.y}px, 0)` }}
      aria-hidden="true"
    >
      {ANGLES.slice(0, burst.particleCount).map((angle, index) => {
        const radians = (angle * Math.PI) / 180;
        const distance = 34 + (index % 3) * 12;
        return (
          <motion.span
            key={angle}
            className={`trail-burst-dot tone-${burst.tone}`}
            initial={{ opacity: 0.95, x: 0, y: 0, scale: 1 }}
            animate={{
              opacity: 0,
              x: Math.cos(radians) * distance,
              y: Math.sin(radians) * distance,
              scale: 0.3,
            }}
            transition={{ duration: 0.55, ease: CHAOS_EASE, delay: index * 0.012 }}
          />
        );
      })}
    </div>
  );
}