"use client";

import { useEffect } from "react";

/**
 * Publishes the on-screen-keyboard / browser-chrome inset as `--vv-bottom` so
 * fixed bottom UI (emote bar/layer) stays visible when the visual viewport
 * shrinks on mobile. Resets to 0 where visualViewport is unavailable.
 */
export function useVisualViewport() {
  useEffect(() => {
    const vv = window.visualViewport;
    const root = document.documentElement;
    if (!vv) {
      root.style.setProperty("--vv-bottom", "0px");
      return;
    }

    const update = () => {
      const inset = Math.max(
        0,
        window.innerHeight - vv.height - vv.offsetTop,
      );
      root.style.setProperty("--vv-bottom", `${Math.round(inset)}px`);
    };

    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      root.style.setProperty("--vv-bottom", "0px");
    };
  }, []);
}