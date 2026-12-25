import { FerrisWheel } from "lucide-react";
import { z } from "zod";

import type { Game } from "@/games/types";

import { Preview } from "./Preview";
import { Prompt } from "./Prompt";
import { Reveal } from "./Reveal";

// The server validates per round engine; this union covers every mode's payload.
const rouletteSubmissionSchema = z.union([
  z.object({ choice: z.enum(["A", "B"]) }),
  z.object({ targetGuestId: z.uuid() }),
  z.object({ choiceIndex: z.number().int().min(0).max(3) }),
]);

export const chaosRoulette: Game = {
  slug: "chaos-roulette",
  index: "08",
  name: "Chaos Roulette",
  shortName: "Roulette",
  tagline: "Four games. One wheel.",
  description:
    "Every round a wheel spins and picks the mini-game: Would You Rather, Hot Takes, Superlatives or Rapid Fire Trivia. Same room, same scoreboard, zero idea what lands next.",
  tone: "violet",
  art: "roulette",
  accent: "var(--color-game-roulette)",
  accentHex: "#ffcf4a",
  players: "3–8 players",
  minPlayers: 3,
  maxPlayers: 8,
  duration: "~8 min",
  meta: "Mixed mode",
  rules: [
    "Each round the wheel spins one of four mini-games — never the same one twice in a row.",
    "Every mini-game keeps its own rules and scoring, so points stay comparable.",
    "Six rounds, one scoreboard. The wheel decides the order.",
  ],
  span: "narrow",
  engine: "roulette",
  phases: {
    submissionTitle: "Place your bets.",
    submissionLabel: "Wheel round closes in",
    revealLabel: "Reveal ends in",
    revealTitle: "The wheel settles.",
  },
  submissionSchema: rouletteSubmissionSchema,
  icon: FerrisWheel,
  scoring: {
    points: [
      { label: "Two-way split", value: "vote +50 · majority +100" },
      { label: "Superlatives", value: "lead +100 · caller +25" },
      { label: "Trivia correct", value: "+100 · speed +50" },
    ],
    note: "Every mini-game keeps its own scoring — the wheel only picks which one runs.",
  },
  components: { Prompt, Reveal, Preview },
};
