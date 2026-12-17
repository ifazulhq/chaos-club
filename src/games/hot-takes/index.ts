import { Flame } from "lucide-react";
import { z } from "zod";

import { DEFAULT_PHASE_COPY, type Game } from "@/games/types";

import { Preview } from "./Preview";
import { Prompt } from "./Prompt";
import { Reveal } from "./Reveal";

export const hotTakes: Game = {
  slug: "hot-takes",
  index: "05",
  name: "Hot Takes",
  shortName: "Hot Takes",
  tagline: "Say it with your chest. Split the room.",
  description:
    "One spicy statement. Agree or disagree, no fence-sitting. Predict the room's split and find out who actually shares your unpopular opinion.",
  tone: "coral",
  art: "hottakes",
  accent: "var(--color-game-hottakes)",
  accentHex: "#ff7a45",
  players: "3–8 players",
  minPlayers: 3,
  maxPlayers: 8,
  duration: "~8 min",
  meta: "Voting",
  rules: [
    "Every player picks agree or disagree — one lock per round.",
    "The room reveals the full split and the majority side.",
    "Predict the majority to bank bonus points. Ties pay nothing.",
  ],
  span: "narrow",
  engine: "binary-vote",
  phases: DEFAULT_PHASE_COPY,
  submissionSchema: z.object({ choice: z.enum(["A", "B"]) }),
  icon: Flame,
  scoring: {
    points: [
      { label: "Lock a vote", value: "+50" },
      { label: "Predict the majority", value: "+100" },
    ],
    note: "A tied split pays no prediction bonus.",
  },
  components: { Prompt, Reveal, Preview },
};