import type { LucideIcon } from "lucide-react";
import type { ComponentType } from "react";
import type { z } from "zod";

import type {
  AnswerViewProps,
  GuessHandler,
  RevealViewProps,
  TextGuessHandler,
} from "@/components/play/types";

export const GAME_SLUGS = [
  "would-you-rather",
  "most-likely-to",
  "guess-the-friend",
  "rapid-fire-trivia",
  "hot-takes",
  "superlatives",
  "draw-and-guess",
  "chaos-roulette",
] as const;

export type GameSlug = (typeof GAME_SLUGS)[number];

export type GameTone = "violet" | "coral" | "lime";
export type GameArt =
  | "wyr"
  | "mlt"
  | "gtf"
  | "trivia"
  | "hottakes"
  | "superlatives"
  | "draw"
  | "roulette";
export type GameEngine =
  | "binary-vote"
  | "player-vote"
  | "author-guess"
  | "trivia"
  | "draw-guess"
  | "roulette";

/** Per-game overrides for the shared stage chrome copy. */
export type GamePhaseCopy = {
  submissionTitle: string;
  submissionLabel?: string;
  revealLabel: string;
  revealTitle: string;
};

export type GameScoring = {
  points: readonly { label: string; value: string }[];
  note: string;
};

export type GameComponents = {
  Prompt: ComponentType<AnswerViewProps>;
  Reveal: ComponentType<
    RevealViewProps & { onGuess: GuessHandler; onTextGuess: TextGuessHandler }
  >;
  Preview: ComponentType;
};

export type Game = {
  slug: GameSlug;
  index: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  tone: GameTone;
  art: GameArt;
  /** Per-game saturated accent token (drives card / room / results). */
  accent: string;
  /** Raw hex for surfaces that cannot resolve CSS variables (OG image). */
  accentHex: string;
  players: string;
  minPlayers: number;
  maxPlayers: number;
  duration: string;
  rules: readonly string[];
  meta: string;
  span: "wide" | "narrow";
  /** Server scoring engine this game runs on. */
  engine: GameEngine;
  phases: GamePhaseCopy;
  submissionSchema: z.ZodTypeAny;
  icon: LucideIcon;
  scoring: GameScoring;
  components: GameComponents;
};

export const DEFAULT_PHASE_COPY: GamePhaseCopy = {
  submissionTitle: "Lock it in.",
  revealLabel: "Reveal ends in",
  revealTitle: "The reveal.",
};

export const AUTHOR_GUESS_PHASE_COPY: GamePhaseCopy = {
  submissionTitle: "Write it down.",
  revealLabel: "Guesses close in",
  revealTitle: "Who said it?",
};