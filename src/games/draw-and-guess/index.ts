import { Paintbrush } from "lucide-react";
import { z } from "zod";

import type { Game } from "@/games/types";

import { Preview } from "./Preview";
import { Prompt } from "./Prompt";
import { Reveal } from "./Reveal";

const strokeSchema = z.object({
  c: z.number().int().min(0).max(7),
  w: z.union([z.literal(8), z.literal(16), z.literal(28)]),
  p: z
    .array(
      z.tuple([
        z.number().min(0).max(1000),
        z.number().min(0).max(1000),
      ]),
    )
    .min(1)
    .max(400),
});

export const drawAndGuess: Game = {
  slug: "draw-and-guess",
  index: "07",
  name: "Draw and Guess",
  shortName: "Draw & Guess",
  tagline: "Bad art. Big guesses.",
  description:
    "One player gets a secret word and draws it stroke by stroke. Everyone else races to type guesses before the clock runs out — and the artist banks points for every solver.",
  tone: "lime",
  art: "draw",
  accent: "var(--color-game-draw)",
  accentHex: "#5fb4ff",
  players: "3–8 players",
  minPlayers: 3,
  maxPlayers: 8,
  duration: "~10 min",
  meta: "Drawing",
  rules: [
    "The artist rotates every round and only they can see the secret word.",
    "The drawing lands when the artist sends it or the timer runs out.",
    "Guessers type answers during the reveal — faster correct guesses score more.",
    "The artist earns points for every player who solves the drawing.",
  ],
  span: "wide",
  engine: "draw-guess",
  phases: {
    submissionTitle: "Draw it.",
    submissionLabel: "Drawing closes in",
    revealLabel: "Guesses close in",
    revealTitle: "What is it?",
  },
  submissionSchema: z
    .object({
      strokes: z.array(strokeSchema).min(1, "Draw something first.").max(80),
    })
    .superRefine((value, ctx) => {
      const total = value.strokes.reduce((sum, stroke) => sum + stroke.p.length, 0);
      if (total > 3000) {
        ctx.addIssue({
          code: "custom",
          path: ["strokes"],
          message: "That drawing is too detailed. Clear some strokes and try again.",
        });
      }
    }),
  icon: Paintbrush,
  scoring: {
    points: [
      { label: "Correct guess", value: "+100" },
      { label: "Speed bonus", value: "up to +100" },
      { label: "Artist bonus per solver", value: "+50" },
    ],
    note: "The artist banks 50 points for every player who cracks the drawing.",
  },
  components: { Prompt, Reveal, Preview },
};
