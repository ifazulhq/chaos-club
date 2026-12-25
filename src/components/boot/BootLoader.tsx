"use client";

import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import {
  BOOT_EXIT_EVENT,
  BOOT_STORAGE_KEY,
  useBootReady,
} from "@/components/boot/useBootReady";
import { GAMING_TRAIL_IMAGES } from "@/config/gaming-trail";
import { useT } from "@/i18n/LocaleProvider";
import { CHAOS_EASE } from "@/lib/motion";

import "@/styles/boot.css";

type Phase = "loading" | "ready" | "exiting" | "done";

const DOODLE_COUNT = 12;

function subscribeNoop() {
  return () => {};
}

function getMountedSnapshot() {
  return true;
}

function getMountedServerSnapshot() {
  return false;
}

function seed(index: number) {
  return ((index * 2654435761) % 1000) / 1000;
}

function doodlePath(index: number) {
  const angle = (index / DOODLE_COUNT) * Math.PI * 2;
  const jitter = seed(index) - 0.5;
  return {
    startX: Math.cos(angle) * 560 + jitter * 120,
    startY: Math.sin(angle) * 340 + jitter * 90,
    startRotate: jitter * 140,
    targetX: Math.cos(angle) * 250,
    targetY: Math.sin(angle) * 132,
  };
}

export function BootLoader({ variant = "full" }: { variant?: "full" | "mini" }) {
  const t = useT();
  const reduce = useReducedMotion();
  const booted = useBootReady();
  const mounted = useSyncExternalStore(
    subscribeNoop,
    getMountedSnapshot,
    getMountedServerSnapshot,
  );
  const [phase, setPhase] = useState<Phase>("loading");
  const [shown, setShown] = useState(0);
  const shownRef = useRef(0);
  const targetRef = useRef(0);
  const finishedRef = useRef(false);

  const beginExit = useCallback(() => setPhase("exiting"), []);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    try {
      sessionStorage.setItem(BOOT_STORAGE_KEY, "1");
    } catch {
      // private mode: loader will simply show again next visit
    }
    document.documentElement.dataset.booted = "1";
    window.dispatchEvent(new CustomEvent(BOOT_EXIT_EVENT));
    setPhase("done");
  }, []);

  useEffect(() => {
    if (booted) return;

    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const minMs = variant === "mini" ? 600 : coarse ? 1500 : 2000;
    const hardMs = variant === "mini" ? 1200 : 4000;
    const start = performance.now();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const bump = (weight: number) => {
      targetRef.current = Math.min(1, targetRef.current + weight);
    };

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => bump(0.4)).catch(() => bump(0.4));
    } else {
      bump(0.4);
    }

    for (const img of GAMING_TRAIL_IMAGES.slice(0, 3)) {
      const probe = new Image();
      probe.onload = () => bump(0.35 / 3);
      probe.onerror = () => bump(0.35 / 3);
      probe.src = img.src;
    }

    fetch("/api/warmup", { cache: "no-store" })
      .then(() => bump(0.25))
      .catch(() => bump(0.25));

    const id = window.setInterval(() => {
      const elapsed = performance.now() - start;
      if (elapsed > hardMs) targetRef.current = 1;
      const target = targetRef.current * 100;
      shownRef.current += (target - shownRef.current) * 0.16;
      if (target - shownRef.current < 0.6) shownRef.current = target;
      setShown(shownRef.current);
      if (shownRef.current >= 99.5 && elapsed >= minMs) {
        window.clearInterval(id);
        if (variant === "mini") beginExit();
        else setPhase("ready");
      }
    }, 50);

    return () => {
      window.clearInterval(id);
      document.body.style.overflow = previousOverflow;
    };
  }, [booted, variant, beginExit]);

  if (booted || phase === "done") return null;

  const exiting = phase === "exiting";
  const absorbed = phase !== "loading";

  // Portaled to body so ancestor transforms can't become its containing block.
  const tree = (
    <div className={`boot-loader boot-loader--${variant}`}>
      <motion.div
        className="boot-curtain"
        initial={false}
        animate={
          exiting
            ? reduce
              ? { opacity: 0 }
              : { clipPath: "inset(0 0 100% 0)" }
            : { clipPath: "inset(0 0 0% 0)", opacity: 1 }
        }
        transition={{
          duration: reduce ? 0.25 : 0.55,
          ease: CHAOS_EASE,
          delay: reduce ? 0 : 0.25,
        }}
        onAnimationComplete={exiting ? finish : undefined}
      />

      <motion.div
        className="boot-stage"
        initial={false}
        animate={exiting ? { opacity: 0 } : { opacity: 1 }}
        transition={{ duration: 0.3, delay: exiting ? 0.25 : 0, ease: CHAOS_EASE }}
      >
        {variant === "full" && (
          <div className="boot-doodles" aria-hidden="true">
            {GAMING_TRAIL_IMAGES.slice(0, DOODLE_COUNT).map((img, index) => {
              const path = doodlePath(index);
              const active = shown >= ((index + 1) / DOODLE_COUNT) * 90;
              return (
                <motion.img
                  key={img.id}
                  src={img.src}
                  alt=""
                  width={44}
                  height={44}
                  className="boot-doodle"
                  initial={{
                    x: path.startX,
                    y: path.startY,
                    rotate: path.startRotate,
                    scale: 0.5,
                    opacity: 0,
                  }}
                  animate={
                    absorbed
                      ? {
                          x: path.targetX * 0.2,
                          y: path.targetY * 0.2,
                          rotate: 0,
                          scale: 0.25,
                          opacity: 0,
                        }
                      : active
                        ? {
                            x: path.targetX,
                            y: path.targetY,
                            rotate: 0,
                            scale: 1,
                            opacity: 1,
                          }
                        : {
                            x: path.startX,
                            y: path.startY,
                            rotate: path.startRotate,
                            scale: 0.5,
                            opacity: 0,
                          }
                  }
                  transition={
                    absorbed
                      ? { duration: 0.4, ease: CHAOS_EASE }
                      : { type: "spring", stiffness: 110, damping: 16, mass: 0.6 }
                  }
                />
              );
            })}
          </div>
        )}

        <div className="boot-wordmark font-display" aria-hidden="true">
          <motion.span
            initial={false}
            animate={exiting && !reduce ? { x: -70, opacity: 0 } : { x: 0, opacity: 1 }}
            transition={{ duration: 0.3, ease: CHAOS_EASE }}
          >
            CHAOS
          </motion.span>
          <motion.span
            className="boot-wordmark-accent"
            initial={false}
            animate={exiting && !reduce ? { x: 70, opacity: 0 } : { x: 0, opacity: 1 }}
            transition={{ duration: 0.3, ease: CHAOS_EASE }}
          >
            CLUB
          </motion.span>
        </div>

        <p className="boot-terminal font-mono-code" aria-hidden="true">
          {t("boot.loading", { percent: Math.round(shown) })}
        </p>
        <div className="boot-bar" aria-hidden="true">
          <motion.span
            initial={false}
            animate={{ scaleX: shown / 100 }}
            transition={{ duration: 0.1, ease: "linear" }}
          />
        </div>

        {variant === "full" && phase === "ready" && (
          <button type="button" className="boot-press font-mono-code" onClick={beginExit}>
            {t("boot.pressStart")}
          </button>
        )}

        <span role="status" className="sr-only">
          {phase === "ready"
            ? t("boot.statusReady")
            : exiting
              ? t("boot.statusExiting")
              : t("boot.statusLoading")}
        </span>
      </motion.div>
    </div>
  );

  return mounted ? createPortal(tree, document.body) : tree;
}