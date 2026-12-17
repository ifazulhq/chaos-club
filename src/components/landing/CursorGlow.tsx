"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { useEffect, useState, useSyncExternalStore } from "react";

function labelFor(target: Element | null): string {
  const interactive = target?.closest("a, button, [role='button']");
  if (!interactive) return "";
  if (interactive.tagName === "A") {
    const href = interactive.getAttribute("href") ?? "";
    return /\/(create-room|join|room\/)/.test(href) ? "PLAY" : "OPEN";
  }
  return "TAP";
}

function subscribeRing(onStoreChange: () => void) {
  const wide = window.matchMedia("(min-width: 1024px)");
  const fine = window.matchMedia("(pointer: fine)");
  wide.addEventListener("change", onStoreChange);
  fine.addEventListener("change", onStoreChange);
  return () => {
    wide.removeEventListener("change", onStoreChange);
    fine.removeEventListener("change", onStoreChange);
  };
}

function getRingSnapshot() {
  return (
    window.matchMedia("(pointer: fine)").matches &&
    window.matchMedia("(min-width: 1024px)").matches
  );
}

function getRingServerSnapshot() {
  return false;
}

export function CursorGlow() {
  const reduce = useReducedMotion();
  const ringEnabled = useSyncExternalStore(
    subscribeRing,
    getRingSnapshot,
    getRingServerSnapshot,
  );
  const [label, setLabel] = useState("");
  const x = useMotionValue(-800);
  const y = useMotionValue(-800);
  const smoothX = useSpring(x, { stiffness: 90, damping: 24, mass: 0.6 });
  const smoothY = useSpring(y, { stiffness: 90, damping: 24, mass: 0.6 });
  const ringLeft = useTransform(x, (value) => value + 266);
  const ringTop = useTransform(y, (value) => value + 266);
  const ringX = useSpring(ringLeft, { stiffness: 520, damping: 38, mass: 0.4 });
  const ringY = useSpring(ringTop, { stiffness: 520, damping: 38, mass: 0.4 });

  useEffect(() => {
    if (reduce) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const move = (event: PointerEvent) => {
      x.set(event.clientX - 280);
      y.set(event.clientY - 280);
    };
    const over = (event: PointerEvent) => {
      setLabel(labelFor(event.target as Element | null));
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
    };
  }, [reduce, x, y]);

  return (
    <>
      <motion.div
        aria-hidden="true"
        className="cursor-glow"
        style={{ x: smoothX, y: smoothY }}
      />
      {ringEnabled && !reduce && (
        <motion.div
          aria-hidden="true"
          className="cursor-ring"
          style={{ x: ringX, y: ringY }}
          initial={{ opacity: 0, scale: 1 }}
          animate={{ opacity: 1, scale: label ? 1.5 : 1 }}
          transition={{ type: "spring", stiffness: 400, damping: 28 }}
        >
          {label && <span className="cursor-label">{label}</span>}
        </motion.div>
      )}
    </>
  );
}