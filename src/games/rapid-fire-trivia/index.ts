import { Timer } from "lucide-react";
import { z } from "zod";

import { DEFAULT_PHASE_COPY, type Game } from "@/games/types";

import { Preview } from "./Preview";
import { Prompt } from "./Prompt";
import { Reveal } from "./Reveal";

export const rapidFireTrivia: Game = {
  slug: "rapid-fire-trivia",
  index: "04",
  name: "Rapid Fire Trivia",
  shortName: "Rapid Fire",
  tagline: "Think fast. Type faster.",
  description:
    "Timed questions, server-checked answers and a speed bonus that rewards the fastest brain in the group chat.",
  tone: "lime",
  art: "trivia",
  accent: "var(--color-game-trivia)",
  accentHex: "#35e0e0",
  players: "2–8 players",
  minPlayers: 2,
  maxPlayers: 8,
  duration: "~6 min",
  meta: "Speed",
  rules: [
    "Answers are validated against the server-side question bank.",
    "Correct answers score. Faster answers score more.",
    "Deadlines are server-enforced — no pause-button cheats.",
  ],
  span: "wide",
  engine: "trivia",
  phases: DEFAULT_PHASE_COPY,
  submissionSchema: z.object({ choiceIndex: z.number().int().min(0).max(3) }),
  icon: Timer,
  scoring: {
    points: [
      { label: "Correct answer", value: "+100" },
      { label: "Speed bonus", value: "up to +50" },
    ],
    note: "Answers are checked against the server-side question bank.",
  },
  components: { Prompt, Reveal, Preview },
};