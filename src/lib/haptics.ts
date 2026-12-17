import { isSoundEnabled } from "@/lib/sound";

export function buzz(pattern: number | number[]) {
  if (typeof navigator === "undefined") return;
  if (!isSoundEnabled()) return;
  if (!window.matchMedia("(pointer: coarse)").matches) return;
  if (typeof navigator.vibrate !== "function") return;
  navigator.vibrate(pattern);
}