export type Cue = "tick" | "go" | "prompt" | "submit" | "reveal" | "win" | "emote";

const STORAGE_KEY = "chaos-sound";

let ctx: AudioContext | null = null;
const listeners = new Set<() => void>();

export function subscribeSound(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

export function setSoundEnabled(enabled: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
  } catch {
    // Private mode: the setting still applies for this page via the toggle state.
  }
  if (enabled) unlockAudio();
  for (const listener of listeners) listener();
}

export function unlockAudio() {
  if (typeof window === "undefined") return;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return;
  if (!ctx) ctx = new Ctor();
  if (ctx.state === "suspended") void ctx.resume();
}

function tone(
  freq: number,
  at: number,
  duration: number,
  type: OscillatorType,
  peak: number,
) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(peak, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + duration + 0.02);
}

export function playCue(cue: Cue) {
  if (!isSoundEnabled()) return;
  unlockAudio();
  if (!ctx || ctx.state !== "running") return;
  const t = ctx.currentTime;
  const peak = 0.06;

  switch (cue) {
    case "tick":
      tone(880, t, 0.06, "square", peak * 0.6);
      break;
    case "go":
      tone(660, t, 0.1, "triangle", peak);
      tone(990, t + 0.1, 0.16, "triangle", peak);
      break;
    case "prompt":
      tone(520, t, 0.09, "sine", peak);
      tone(700, t + 0.08, 0.12, "sine", peak);
      break;
    case "submit":
      tone(740, t, 0.09, "triangle", peak);
      break;
    case "reveal":
      tone(400, t, 0.12, "sine", peak);
      tone(600, t + 0.1, 0.12, "sine", peak);
      tone(800, t + 0.2, 0.16, "sine", peak);
      break;
    case "win":
      tone(523, t, 0.12, "triangle", peak);
      tone(659, t + 0.11, 0.12, "triangle", peak);
      tone(784, t + 0.22, 0.22, "triangle", peak);
      break;
    case "emote":
      tone(980, t, 0.06, "sine", peak * 0.7);
      break;
  }
}