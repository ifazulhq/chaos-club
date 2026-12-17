import { Vote } from "lucide-react";
import { z } from "zod";

import { DEFAULT_PHASE_COPY, type Game } from "@/games/types";

import { Preview } from "./Preview";
import { Prompt } from "./Prompt";
import { Reveal } from "./Reveal";

export const wouldYouRather: Game = {
  slug: "would-you-rather",
  index: "01",
  name: "Would You Rather?",
  shortName: "Would You Rather",
  tagline: "Impossible choices. Zero mercy.",
  description:
    "Two cursed options. One group vote. Pick a side, predict the room and find out which of your friends is a certified menace.",
  tone: "violet",
  art: "wyr",
  accent: "var(--color-game-wyr)",
  accentHex: "#ff5fa2",
  players: "3–8 players",
  minPlayers: 3,
  maxPlayers: 8,
  duration: "~8 min",
  meta: "Voting",
  rules: [
    "Every player locks in one choice per round — no take-backs.",
    "The room reveals both totals and the full vote split.",
    "Predict the majority to bank bonus points.",
  ],
  span: "wide",
  engine: "binary-vote",
  phases: DEFAULT_PHASE_COPY,
  submissionSchema: z.object({ choice: z.enum(["A", "B"]) }),
  icon: Vote,
  scoring: {
    points: [
      { label: "Lock a vote", value: "+50" },
      { label: "Predict the majority", value: "+100" },
    ],
    note: "A tied majority pays no prediction bonus.",
  },
  components: { Prompt, Reveal, Preview },
};