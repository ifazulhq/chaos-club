export const CHAOS_EASE = [0.22, 1, 0.36, 1] as const;

export const motionTokens = {
  fast: 0.18,
  base: 0.32,
  slow: 0.6,
  cinematic: 0.9,
  stagger: 0.06,
  ease: CHAOS_EASE,
} as const;

export const revealViewport = { once: true, amount: 0.25 } as const;
