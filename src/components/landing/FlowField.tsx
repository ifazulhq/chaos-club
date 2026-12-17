"use client";

import { useEffect, useRef } from "react";

import { useTrailEnvironment } from "@/hooks/useTrailEnvironment";

export function FlowField() {
  const env = useTrailEnvironment();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const enabled =
    env.ready &&
    !env.reducedMotion &&
    !env.isCoarsePointer &&
    !env.isLowPower;

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    void import("./flow-field-engine").then(({ startFlowField }) => {
      if (cancelled) return;
      cleanup = startFlowField(canvas);
    });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [enabled]);

  if (!enabled) return null;
  return <canvas ref={canvasRef} className="hero-flowfield" aria-hidden="true" />;
}