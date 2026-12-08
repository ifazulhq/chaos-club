"use client";

import { useEffect, useState } from "react";

type NavigatorHints = Navigator & {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
    effectiveType?: string;
  };
};

export type TrailEnvironment = {
  ready: boolean;
  reducedMotion: boolean;
  isCoarsePointer: boolean;
  isLowPower: boolean;
};

const DEFAULT_ENV: TrailEnvironment = {
  ready: false,
  reducedMotion: false,
  isCoarsePointer: false,
  isLowPower: false,
};

function detectLowPower(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as NavigatorHints;

  const cores = typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : 8;
  const memory = typeof nav.deviceMemory === "number" ? nav.deviceMemory : 8;
  const saveData = nav.connection?.saveData === true;
  const slowNet =
    nav.connection?.effectiveType === "slow-2g" ||
    nav.connection?.effectiveType === "2g";

  return saveData || slowNet || cores <= 4 || memory <= 4;
}

export function useTrailEnvironment(): TrailEnvironment {
  const [env, setEnv] = useState<TrailEnvironment>(DEFAULT_ENV);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointerQuery = window.matchMedia("(hover: none), (pointer: coarse)");

    const update = () => {
      setEnv({
        ready: true,
        reducedMotion: motionQuery.matches,
        isCoarsePointer: pointerQuery.matches,
        isLowPower: detectLowPower(),
      });
    };

    update();
    motionQuery.addEventListener("change", update);
    pointerQuery.addEventListener("change", update);

    return () => {
      motionQuery.removeEventListener("change", update);
      pointerQuery.removeEventListener("change", update);
    };
  }, []);

  return env;
}
