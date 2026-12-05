"use client";

import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useEffect } from "react";

export function CursorGlow() {
  const reduce = useReducedMotion();
  const x = useMotionValue(-800);
  const y = useMotionValue(-800);
  const smoothX = useSpring(x, { stiffness: 90, damping: 24, mass: 0.6 });
  const smoothY = useSpring(y, { stiffness: 90, damping: 24, mass: 0.6 });

  useEffect(() => {
    if (reduce) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const move = (event: PointerEvent) => {
      x.set(event.clientX - 280);
      y.set(event.clientY - 280);
    };

    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [reduce, x, y]);

  return (
    <motion.div
      aria-hidden="true"
      className="cursor-glow"
      style={{ x: smoothX, y: smoothY }}
    />
  );
}
