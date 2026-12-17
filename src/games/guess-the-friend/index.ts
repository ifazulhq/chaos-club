import { EyeOff } from "lucide-react";
import { z } from "zod";

import { AUTHOR_GUESS_PHASE_COPY, type Game } from "@/games/types";

import { Preview } from "./Preview";
import { Prompt } from "./Prompt";
import { Reveal } from "./Reveal";

export const guessTheFriend: Game = {
  slug: "guess-the-friend",
  index: "03",
  name: "Guess the Friend",
  shortName: "Guess the Friend",
  tagline: "Anonymous answers. Suspicious friends.",
  description:
    "Everyone answers the same question. Answers are shuffled and anonymised. Guess the author before the room exposes them.",
  tone: "coral",
  art: "gtf",
  accent: "var(--color-game-gtf)",
  accentHex: "#9270ff",
  players: "3–8 players",
  minPlayers: 3,
  maxPlayers: 8,
  duration: "~10 min",
  meta: "Deduction",
  rules: [
    "Answers stay sealed until the submission window closes.",
    "Authorship is hidden and order is randomised.",
    "Correct guesses score. Your own answer is never offered.",
  ],
  span: "narrow",
  engine: "author-guess",
  phases: AUTHOR_GUESS_PHASE_COPY,
  submissionSchema: z.object({
    text: z
      .string()
      .trim()
      .min(1, "Write an answer first.")
      .max(180, "Keep answers under 180 characters."),
  }),
  icon: EyeOff,
  scoring: {
    points: [
      { label: "Correct author guess", value: "+150" },
      { label: "Someone guesses your answer", value: "+25" },
    ],
    note: "Authorship and answer order stay hidden until the reveal.",
  },
  components: { Prompt, Reveal, Preview },
};