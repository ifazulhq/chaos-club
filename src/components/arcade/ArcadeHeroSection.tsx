"use client";

import { MotionConfig, motion } from "motion/react";
import { Hand, MousePointer2, Pause, Play, Sparkles } from "lucide-react";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { Magnetic } from "@/components/animations/Magnetic";
import {
  GamingTrailCard,
  type TrailItem,
} from "@/components/arcade/GamingTrailCard";
import { TrailBurst, type BurstItem } from "@/components/arcade/TrailBurst";
import { ScrollIndicator } from "@/components/landing/ScrollIndicator";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { GAMING_TRAIL_IMAGES } from "@/config/gaming-trail";
import { GAME_COUNT_WORD } from "@/games/registry";
import { useTrailEnvironment } from "@/hooks/useTrailEnvironment";
import { CHAOS_EASE } from "@/lib/motion";
import {
  distanceBetween,
  resolveTrailPosition,
  type Point,
  type SafeBox,
} from "@/lib/trail-geometry";

const TRAIL_ROTATIONS = [-5.5, 4, -3.5, 5.5, -4.5, 3, -2.5] as const;

const headlineContainer = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.075, delayChildren: 0.08 },
  },
};

const wordVariant = {
  hidden: { y: "118%", rotate: 3 },
  show: {
    y: "0%",
    rotate: 0,
    transition: { duration: 0.9, ease: CHAOS_EASE },
  },
};

function HeroWord({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className="hero-word-mask">
      <motion.span
        variants={wordVariant}
        className={`hero-word ${className ?? ""}`}
      >
        {children}
      </motion.span>
    </span>
  );
}

function clampDrift(delta: number) {
  return Math.max(-10, Math.min(10, delta));
}

function createShuffledIndices(count: number, avoidFirst: number): number[] {
  const pool = Array.from({ length: count }, (_, idx) => idx);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  if (pool.length > 1 && pool[0] === avoidFirst) {
    const last = pool.length - 1;
    const tmp = pool[0];
    pool[0] = pool[last];
    pool[last] = tmp;
  }
  return pool;
}

export function ArcadeHeroSection() {
  const env = useTrailEnvironment();
  const reducedMotion = env.reducedMotion;

  const [paused, setPaused] = useState(false);
  const [items, setItems] = useState<TrailItem[]>([]);
  const [bursts, setBursts] = useState<BurstItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHoveringArena, setIsHoveringArena] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const touchStageRef = useRef<HTMLDivElement>(null);
  const safeBoxesRef = useRef<SafeBox[]>([]);
  const lastAnchorRef = useRef<Point | null>(null);
  const lastPointerRef = useRef<Point | null>(null);
  const lastMoveAtRef = useRef(0);
  const lastSpawnAtRef = useRef(0);
  const shuffledBagRef = useRef<number[]>([]);
  const lastPickedRef = useRef(-1);
  const nextIdRef = useRef(1);
  const itemsRef = useRef<TrailItem[]>([]);
  const timersRef = useRef<Map<number, number>>(new Map());
  const exitTimersRef = useRef<Map<number, number>>(new Map());
  const burstTimersRef = useRef<Map<number, number>>(new Map());
  const dragRef = useRef<{
    pointerId: number;
    lastX: number;
    lastY: number;
    lastSpawnAt: number;
  } | null>(null);

  const maxActive = env.isLowPower ? 3 : 5;
  const minDistance = env.isLowPower ? 122 : 88;
  const minIntervalMs = env.isLowPower ? 155 : 100;
  const lingerMs = env.isLowPower ? 540 : 720;
  const exitDurationMs = env.isLowPower ? 280 : 380;

  const commitItems = useCallback((next: TrailItem[]) => {
    itemsRef.current = next;
    setItems(next);
  }, []);

  // Each card leaves the DOM on its own exit timer, so long sweeps never pile
  // up invisible cards waiting for AnimatePresence to clear a whole batch.
  const startExit = useCallback(
    (id: number) => {
      const lingerTimer = timersRef.current.get(id);
      if (lingerTimer !== undefined) {
        window.clearTimeout(lingerTimer);
        timersRef.current.delete(id);
      }

      const current = itemsRef.current;
      const target = current.find((entry) => entry.id === id);
      if (!target || target.exiting) return;

      commitItems(
        current.map((entry) =>
          entry.id === id ? { ...entry, exiting: true } : entry,
        ),
      );

      const exitTimer = window.setTimeout(() => {
        exitTimersRef.current.delete(id);
        commitItems(itemsRef.current.filter((entry) => entry.id !== id));
      }, exitDurationMs + 40);
      exitTimersRef.current.set(id, exitTimer);
    },
    [commitItems, exitDurationMs],
  );

  const clearTrail = useCallback(() => {
    for (const timerId of timersRef.current.values()) {
      window.clearTimeout(timerId);
    }
    timersRef.current.clear();
    for (const timerId of exitTimersRef.current.values()) {
      window.clearTimeout(timerId);
    }
    exitTimersRef.current.clear();
    for (const timerId of burstTimersRef.current.values()) {
      window.clearTimeout(timerId);
    }
    burstTimersRef.current.clear();
    dragRef.current = null;
    setBursts([]);
    commitItems([]);
  }, [commitItems]);

  const drawRandomDoodleIndex = useCallback(() => {
    if (shuffledBagRef.current.length === 0) {
      shuffledBagRef.current = createShuffledIndices(
        GAMING_TRAIL_IMAGES.length,
        lastPickedRef.current,
      );
    }
    const picked = shuffledBagRef.current.shift() ?? 0;
    lastPickedRef.current = picked;
    return picked;
  }, []);

  const handleTogglePause = useCallback(() => {
    const nextPaused = !paused;
    if (nextPaused) {
      clearTrail();
    }
    setPaused(nextPaused);
  }, [paused, clearTrail]);

  const measureSafeZones = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const stageRect = stage.getBoundingClientRect();
    const safeNodes = stage.querySelectorAll<HTMLElement>("[data-trail-safe]");
    const boxes: SafeBox[] = [];

    safeNodes.forEach((node) => {
      if (node.offsetParent === null) return;
      const rect = node.getBoundingClientRect();
      boxes.push({
        left: rect.left - stageRect.left,
        top: rect.top - stageRect.top,
        right: rect.right - stageRect.left,
        bottom: rect.bottom - stageRect.top,
      });
    });

    safeBoxesRef.current = boxes;
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    measureSafeZones();

    const observer = new ResizeObserver(() => {
      measureSafeZones();
    });
    observer.observe(stage);

    const safeNodes = stage.querySelectorAll<HTMLElement>("[data-trail-safe]");
    safeNodes.forEach((node) => observer.observe(node));

    window.addEventListener("resize", measureSafeZones, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measureSafeZones);
    };
  }, [measureSafeZones, env.ready]);

  useEffect(() => {
    const timers = timersRef.current;
    const exitTimers = exitTimersRef.current;
    const burstTimers = burstTimersRef.current;
    return () => {
      for (const timerId of timers.values()) {
        window.clearTimeout(timerId);
      }
      timers.clear();
      for (const timerId of exitTimers.values()) {
        window.clearTimeout(timerId);
      }
      exitTimers.clear();
      for (const timerId of burstTimers.values()) {
        window.clearTimeout(timerId);
      }
      burstTimers.clear();
    };
  }, []);

  const spawnCard = useCallback(
    (params: {
      x: number;
      y: number;
      driftX: number;
      driftY: number;
      imageIndex: number;
      singleMode?: boolean;
      durationMs: number;
      limit: number;
      rotate?: number;
    }) => {
      const {
        x,
        y,
        driftX,
        driftY,
        imageIndex,
        singleMode = false,
        durationMs,
        limit,
        rotate: rotateOverride,
      } = params;

      const id = nextIdRef.current++;
      const image = GAMING_TRAIL_IMAGES[imageIndex];
      const rotate =
        rotateOverride ?? TRAIL_ROTATIONS[id % TRAIL_ROTATIONS.length];

      const newItem: TrailItem = {
        id,
        image,
        x,
        y,
        rotate,
        driftX,
        driftY,
        zIndex: 10 + (id % 20),
        exiting: false,
      };

      setActiveIndex(imageIndex);

      if (singleMode) {
        for (const old of itemsRef.current) {
          if (!old.exiting) startExit(old.id);
        }
      } else {
        const active = itemsRef.current.filter((entry) => !entry.exiting);
        const excess = active.length - (limit - 1);
        if (excess > 0) {
          for (const old of active.slice(0, excess)) startExit(old.id);
        }
      }

      commitItems([...itemsRef.current, newItem]);

      const timeoutId = window.setTimeout(() => startExit(id), durationMs);
      timersRef.current.set(id, timeoutId);
    },
    [commitItems, startExit],
  );

  const spawnBurst = useCallback(
    (x: number, y: number, tone: string) => {
      const id = nextIdRef.current++;
      const burst: BurstItem = {
        id,
        x,
        y,
        tone,
        particleCount: env.isLowPower ? 5 : 8,
      };
      setBursts((current) => [...current, burst]);
      const timerId = window.setTimeout(() => {
        burstTimersRef.current.delete(id);
        setBursts((current) => current.filter((entry) => entry.id !== id));
      }, 700);
      burstTimersRef.current.set(id, timerId);
    },
    [env.isLowPower],
  );

  const handleDesktopPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (reducedMotion || paused) return;
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      if (env.isCoarsePointer) return;

      const stage = stageRef.current;
      if (!stage) return;

      const targetEl = event.target as Element | null;
      if (targetEl?.closest("[data-trail-safe], a, button, input")) {
        lastPointerRef.current = null;
        return;
      }

      const rect = stage.getBoundingClientRect();
      const rawX = event.clientX - rect.left;
      const rawY = event.clientY - rect.top;
      const now = performance.now();

      const prevPointer = lastPointerRef.current;
      const prevMoveAt = lastMoveAtRef.current;
      lastPointerRef.current = { x: rawX, y: rawY };
      lastMoveAtRef.current = now;

      if (now - lastSpawnAtRef.current < minIntervalMs) return;

      const anchor = lastAnchorRef.current;
      if (anchor && distanceBetween(anchor, { x: rawX, y: rawY }) < minDistance) {
        return;
      }

      const cardWidth = rect.width < 900 ? 144 : 168;
      const cardHeight = rect.width < 900 ? 192 : 224;

      const resolved = resolveTrailPosition({
        rawX,
        rawY,
        containerWidth: rect.width,
        containerHeight: rect.height,
        cardWidth,
        cardHeight,
        edgePad: 20,
        safeBoxes: safeBoxesRef.current,
      });

      if (!resolved) return;

      const driftX = prevPointer ? clampDrift((rawX - prevPointer.x) * 0.25) : 0;
      const driftY = prevPointer ? clampDrift((rawY - prevPointer.y) * 0.25) : 0;
      const dt = Math.max(now - prevMoveAt, 8);
      const velocityX = prevPointer ? ((rawX - prevPointer.x) / dt) * 16 : 0;
      const rotate =
        Math.max(-13, Math.min(13, velocityX * 0.55)) +
        TRAIL_ROTATIONS[nextIdRef.current % TRAIL_ROTATIONS.length] * 0.35;

      const idx = drawRandomDoodleIndex();

      lastAnchorRef.current = { x: rawX, y: rawY };
      lastSpawnAtRef.current = now;

      spawnCard({
        x: resolved.x,
        y: resolved.y,
        driftX,
        driftY,
        imageIndex: idx,
        durationMs: lingerMs,
        limit: maxActive,
        rotate,
      });
    },
    [
      reducedMotion,
      paused,
      env.isCoarsePointer,
      minIntervalMs,
      minDistance,
      drawRandomDoodleIndex,
      lingerMs,
      maxActive,
      spawnCard,
    ],
  );

  const handleDesktopPointerLeave = useCallback(() => {
    setIsHoveringArena(false);
    lastPointerRef.current = null;
    lastAnchorRef.current = null;
    lastMoveAtRef.current = 0;
  }, []);

  const resolvePreviewPoint = useCallback(
    (clientX?: number, clientY?: number): Point | null => {
      const stage = stageRef.current;
      if (!stage) return null;

      const stageRect = stage.getBoundingClientRect();
      const touchStage = touchStageRef.current;
      const touchStageVisible =
        touchStage !== null && touchStage.offsetParent !== null;

      const cardW = 136;
      const cardH = 181;

      if (touchStageVisible && touchStage) {
        const zoneRect = touchStage.getBoundingClientRect();
        const pad = 12;
        const minX = zoneRect.left - stageRect.left + cardW / 2 + pad;
        const maxX = zoneRect.right - stageRect.left - cardW / 2 - pad;
        const minY = zoneRect.top - stageRect.top + cardH / 2 + pad;
        const maxY = zoneRect.bottom - stageRect.top - cardH / 2 - pad;

        return {
          x:
            typeof clientX === "number"
              ? Math.min(
                  Math.max(clientX - stageRect.left, minX),
                  Math.max(minX, maxX),
                )
              : (minX + maxX) / 2,
          y:
            typeof clientY === "number"
              ? Math.min(
                  Math.max(clientY - stageRect.top, minY),
                  Math.max(minY, maxY),
                )
              : (minY + maxY) / 2,
        };
      }

      return resolveTrailPosition({
        rawX:
          typeof clientX === "number"
            ? clientX - stageRect.left
            : stageRect.width * 0.72,
        rawY:
          typeof clientY === "number"
            ? clientY - stageRect.top
            : stageRect.height * 0.45,
        containerWidth: stageRect.width,
        containerHeight: stageRect.height,
        cardWidth: cardW,
        cardHeight: cardH,
        edgePad: 20,
        safeBoxes: safeBoxesRef.current,
      });
    },
    [],
  );

  const triggerMobileTapPreview = useCallback(
    (clientX?: number, clientY?: number, forcedIndex?: number) => {
      const idx =
        typeof forcedIndex === "number" ? forcedIndex : drawRandomDoodleIndex();

      if (reducedMotion) {
        setActiveIndex(idx);
        return;
      }

      const point = resolvePreviewPoint(clientX, clientY);
      if (!point) return;

      spawnCard({
        x: point.x,
        y: point.y,
        driftX: 0,
        driftY: -4,
        imageIndex: idx,
        singleMode: true,
        durationMs: 1400,
        limit: 1,
      });
      spawnBurst(point.x, point.y, GAMING_TRAIL_IMAGES[idx].tone);
    },
    [
      drawRandomDoodleIndex,
      reducedMotion,
      resolvePreviewPoint,
      spawnCard,
      spawnBurst,
    ],
  );

  const handleTouchDragMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
      if (reducedMotion || paused) return;

      const now = performance.now();
      const dx = event.clientX - drag.lastX;
      const dy = event.clientY - drag.lastY;
      if (Math.hypot(dx, dy) < 56 || now - drag.lastSpawnAt < 130) return;

      const point = resolvePreviewPoint(event.clientX, event.clientY);
      if (!point) return;

      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      drag.lastSpawnAt = now;

      spawnCard({
        x: point.x,
        y: point.y,
        driftX: clampDrift(dx * 0.25),
        driftY: clampDrift(dy * 0.25),
        imageIndex: drawRandomDoodleIndex(),
        durationMs: 900,
        limit: env.isLowPower ? 2 : 3,
        rotate: Math.max(-12, Math.min(12, dx * 0.2)),
      });
    },
    [
      reducedMotion,
      paused,
      resolvePreviewPoint,
      spawnCard,
      drawRandomDoodleIndex,
      env.isLowPower,
    ],
  );

  const handleTouchDragEnd = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (dragRef.current?.pointerId === event.pointerId) {
        dragRef.current = null;
      }
    },
    [],
  );

  const handleTouchStageTap = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      triggerMobileTapPreview(event.clientX, event.clientY);
      if (event.pointerType === "touch" || event.pointerType === "pen") {
        dragRef.current = {
          pointerId: event.pointerId,
          lastX: event.clientX,
          lastY: event.clientY,
          lastSpawnAt: performance.now(),
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    },
    [triggerMobileTapPreview],
  );

  const handleStagePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
      const targetEl = event.target as Element | null;
      if (targetEl?.closest("a, button, input, [role='button'], [data-trail-safe]")) {
        return;
      }
      triggerMobileTapPreview(event.clientX, event.clientY);
      dragRef.current = {
        pointerId: event.pointerId,
        lastX: event.clientX,
        lastY: event.clientY,
        lastSpawnAt: performance.now(),
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [triggerMobileTapPreview],
  );

  const handleStagePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.pointerType === "touch" || event.pointerType === "pen") {
        handleTouchDragMove(event);
        return;
      }
      handleDesktopPointerMove(event);
    },
    [handleTouchDragMove, handleDesktopPointerMove],
  );

  const handleDockSelect = useCallback(
    (index: number, buttonEl?: HTMLButtonElement | null) => {
      lastPickedRef.current = index;
      setActiveIndex(index);

      buttonEl?.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "nearest",
        inline: "nearest",
      });

      if (reducedMotion) return;

      const stage = stageRef.current;
      if (!stage) return;

      const stageRect = stage.getBoundingClientRect();
      const isCompact = env.isCoarsePointer || stageRect.width < 1024;

      if (isCompact) {
        triggerMobileTapPreview(undefined, undefined, index);
        return;
      }

      const cardWidth = stageRect.width < 900 ? 144 : 168;
      const cardHeight = stageRect.width < 900 ? 192 : 224;
      const targetX = stageRect.width * 0.72;
      const targetY = stageRect.height * 0.44;

      const resolved = resolveTrailPosition({
        rawX: targetX,
        rawY: targetY,
        containerWidth: stageRect.width,
        containerHeight: stageRect.height,
        cardWidth,
        cardHeight,
        edgePad: 20,
        safeBoxes: safeBoxesRef.current,
      });

      if (!resolved) return;

      spawnCard({
        x: resolved.x,
        y: resolved.y,
        driftX: 0,
        driftY: -5,
        imageIndex: index,
        durationMs: Math.max(lingerMs, 950),
        limit: maxActive,
      });
    },
    [
      reducedMotion,
      env.isCoarsePointer,
      triggerMobileTapPreview,
      spawnCard,
      lingerMs,
      maxActive,
    ],
  );

  const activeImage = GAMING_TRAIL_IMAGES[activeIndex];
  const totalCountLabel = String(GAMING_TRAIL_IMAGES.length).padStart(2, "0");

  const modeLabel = useMemo(() => {
    if (reducedMotion) return "Reduced motion · Static gallery";
    if (env.ready && env.isCoarsePointer) {
      return env.isLowPower ? "Tap or drag · 2 max" : "Tap or drag · 3 max";
    }
    if (paused) return "Trail paused";
    if (env.ready && env.isLowPower) return "Eco trail · 3 max";
    return "Cursor trail active · 5 max";
  }, [reducedMotion, env.ready, env.isCoarsePointer, paused, env.isLowPower]);

  const visibleItems = paused || reducedMotion ? [] : items;
  const showIdlePrompt = !reducedMotion && !paused && visibleItems.length === 0;
  const shouldPulsePhrases = !reducedMotion && !env.isLowPower;

  return (
    <MotionConfig reducedMotion="user">
    <section
      id="top"
      className="hero arcade-hero relative isolate"
      data-low-power={env.isLowPower ? "true" : "false"}
    >
      <div className="hero-atmosphere" aria-hidden="true" />
      <div className="hero-gridlines" aria-hidden="true" />

      <div className="container-page relative z-10 flex min-h-svh flex-col justify-center pb-20 pt-24 sm:pb-24 sm:pt-28">
        <div
          ref={stageRef}
          className="arcade-stage"
          onPointerEnter={() => setIsHoveringArena(true)}
          onPointerMove={handleStagePointerMove}
          onPointerDown={handleStagePointerDown}
          onPointerUp={handleTouchDragEnd}
          onPointerCancel={handleTouchDragEnd}
          onPointerLeave={handleDesktopPointerLeave}
        >
          <span className="arcade-corner arcade-corner--tl" aria-hidden="true" />
          <span className="arcade-corner arcade-corner--tr" aria-hidden="true" />
          <span className="arcade-corner arcade-corner--bl" aria-hidden="true" />
          <span className="arcade-corner arcade-corner--br" aria-hidden="true" />

          {/* Trail layer stays strictly inside the stage and beneath protected copy/controls */}
          {!reducedMotion && (
            <div className="trail-layer" aria-hidden="true">
              {visibleItems.map((item) => (
                <GamingTrailCard
                  key={item.id}
                  item={item}
                  isLowPower={env.isLowPower}
                  isMobile={env.isCoarsePointer}
                />
              ))}
              {bursts.map((burst) => (
                <TrailBurst key={burst.id} burst={burst} />
              ))}
            </div>
          )}

          <div className="arcade-stage-grid">
            {/* Protected Editorial & CTA Safe Zone */}
            <div className="arcade-copy-zone" data-trail-safe="true">
              <p
                className={
                  shouldPulsePhrases
                    ? "arcade-status-phrase"
                    : "arcade-status-phrase arcade-status-phrase--steady"
                }
              >
                {GAME_COUNT_WORD} games. One group chat.
              </p>

              <motion.h1
                className="arcade-hero-type mt-5 sm:mt-6"
                aria-label="Your squad. Your arena. Your chaos."
                variants={headlineContainer}
                initial="hidden"
                animate="show"
              >
                <span className="hero-line">
                  <HeroWord>YOUR</HeroWord>
                  <HeroWord className="hero-word--violet">SQUAD.</HeroWord>
                </span>
                <span className="hero-line">
                  <HeroWord>YOUR</HeroWord>
                  <HeroWord className="hero-word--coral">ARENA.</HeroWord>
                </span>
                <span className="hero-line">
                  <HeroWord>YOUR</HeroWord>
                  <HeroWord className="hero-word--chaos">CHAOS.</HeroWord>
                </span>
                <span className="arcade-spark" aria-hidden="true">
                  <Sparkles className="size-full" strokeWidth={1.4} />
                </span>
              </motion.h1>

              <p className="mt-5 max-w-md text-[0.95rem] leading-relaxed text-muted sm:text-[1.03rem]">
                The ultimate multiplayer playground for your group chat. Sweep
                across the gaming arena to trace tonight&apos;s doodle deck,
                then drop a six-character room code and play.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Magnetic>
                  <ButtonLink href="/create-room" size="large">
                    Create a Room
                  </ButtonLink>
                </Magnetic>
                <Magnetic strength={6}>
                  <ButtonLink
                    href="/join"
                    variant="ghost"
                    size="large"
                    icon={false}
                  >
                    Join a Room
                    <span aria-hidden="true" className="ml-1 text-highlight">
                      →
                    </span>
                  </ButtonLink>
                </Magnetic>
              </div>

              <p className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted/90">
                <span>No sign-up</span>
                <span
                  aria-hidden="true"
                  className="size-1 rounded-full bg-muted/50"
                />
                <span>6-character rooms</span>
                <span
                  aria-hidden="true"
                  className="size-1 rounded-full bg-muted/50"
                />
                <span>Built for phones</span>
              </p>
            </div>

            {/* Desktop Open Trail Zone */}
            <div className="arcade-open-field hidden lg:flex">
              {reducedMotion ? (
                <div className="arcade-static-spotlight" data-trail-safe="true">
                  <figure
                    className={`trail-card trail-card--static tone-${activeImage.tone}`}
                  >
                    <div className="trail-card-frame">
                      <Image
                        src={activeImage.src}
                        alt={activeImage.alt}
                        width={activeImage.width}
                        height={activeImage.height}
                        unoptimized
                        className="trail-card-img"
                      />
                      <div className="trail-card-scrim" />
                      <figcaption className="trail-card-caption">
                        <span className="trail-card-index">
                          {activeImage.index}
                        </span>
                        <span className="trail-card-title">
                          {activeImage.title}
                        </span>
                      </figcaption>
                    </div>
                  </figure>
                  <p className="mt-3 text-center text-xs text-muted">
                    Select any gaming doodle below to preview
                  </p>
                </div>
              ) : (
                <div
                  className={`arcade-reticle ${
                    !showIdlePrompt || isHoveringArena
                      ? "arcade-reticle--quiet"
                      : ""
                  }`}
                  aria-hidden="true"
                >
                  <div className="arcade-reticle-ring" />
                  <div className="arcade-reticle-core">
                    {env.isCoarsePointer ? (
                      <Hand className="size-4 text-highlight" />
                    ) : (
                      <MousePointer2 className="size-4 text-highlight" />
                    )}
                    <span>
                      {env.isCoarsePointer
                        ? "Tap the arena to preview"
                        : "Move cursor across the arena"}
                    </span>
                    <small>
                      {env.isCoarsePointer
                        ? "One doodle per tap · drag for a trail"
                        : "Random gaming doodles follow your path"}
                    </small>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile / Touch Dedicated Tap Preview Zone */}
            <div
              ref={touchStageRef}
              role="button"
              tabIndex={0}
              aria-label="Tap to preview gaming doodle cards"
              className="arcade-touch-stage lg:hidden"
              onPointerDown={handleTouchStageTap}
              onPointerMove={handleTouchDragMove}
              onPointerUp={handleTouchDragEnd}
              onPointerCancel={handleTouchDragEnd}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  triggerMobileTapPreview();
                }
              }}
            >
              {reducedMotion ? (
                <div className="arcade-static-spotlight">
                  <figure
                    className={`trail-card trail-card--mobile trail-card--static tone-${activeImage.tone}`}
                  >
                    <div className="trail-card-frame">
                      <Image
                        src={activeImage.src}
                        alt={activeImage.alt}
                        width={activeImage.width}
                        height={activeImage.height}
                        unoptimized
                        className="trail-card-img"
                      />
                      <div className="trail-card-scrim" />
                      <figcaption className="trail-card-caption">
                        <span className="trail-card-index">
                          {activeImage.index}
                        </span>
                        <span className="trail-card-title">
                          {activeImage.title}
                        </span>
                      </figcaption>
                    </div>
                  </figure>
                </div>
              ) : (
                <div
                  className={`arcade-touch-hint ${
                    visibleItems.length > 0 ? "opacity-25" : "opacity-100"
                  }`}
                >
                  <Hand className="size-4 text-highlight" aria-hidden="true" />
                  <span>Tap or drag here to preview gaming doodles</span>
                  <small>
                    {activeImage.index} / {totalCountLabel} · {activeImage.title}
                  </small>
                </div>
              )}
            </div>
          </div>

          {/* Protected Bottom HUD Dock */}
          <div className="arcade-hud" data-trail-safe="true">
            <div className="arcade-hud-status">
              <span
                className={
                  shouldPulsePhrases && !paused
                    ? "arcade-status-phrase"
                    : "arcade-status-phrase arcade-status-phrase--steady"
                }
              >
                {modeLabel}
              </span>
              <span className="arcade-hud-active">
                <strong>{activeImage.index}</strong> / {totalCountLabel} ·{" "}
                {activeImage.title}
              </span>
            </div>

            <div className="arcade-hud-controls">
              <div
                className="arcade-reel"
                role="group"
                aria-label="Gaming doodle sequence"
              >
                {GAMING_TRAIL_IMAGES.map((img, index) => {
                  const isActive = index === activeIndex;
                  return (
                    <button
                      key={img.id}
                      type="button"
                      onClick={(event) =>
                        handleDockSelect(index, event.currentTarget)
                      }
                      aria-label={`Preview ${img.title} (${img.tag})`}
                      aria-pressed={isActive}
                      className={`arcade-reel-item ${
                        isActive ? "is-active" : ""
                      }`}
                    >
                      <Image
                        src={img.src}
                        alt={img.alt}
                        width={img.width}
                        height={img.height}
                        unoptimized
                        loading={index < 3 ? "eager" : "lazy"}
                        className="arcade-reel-thumb"
                      />
                    </button>
                  );
                })}
              </div>

              {!reducedMotion && !env.isCoarsePointer && (
                <button
                  type="button"
                  onClick={handleTogglePause}
                  className="arcade-toggle-btn"
                  aria-pressed={paused}
                  aria-label={paused ? "Resume gaming trail" : "Pause gaming trail"}
                >
                  {paused ? (
                    <>
                      <Play className="size-3.5" aria-hidden="true" />
                      <span>Resume</span>
                    </>
                  ) : (
                    <>
                      <Pause className="size-3.5" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <ScrollIndicator />
    </section>
    </MotionConfig>
  );
}
