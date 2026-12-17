import { Sparkles } from "lucide-react";
import { z } from "zod";

import { DEFAULT_PHASE_COPY, type Game } from "@/games/types";

import { Preview } from "./Preview";
import { Prompt } from "./Prompt";
import { Reveal } from "./Reveal";

export const mostLikelyTo: Game = {
  slug: "most-likely-to",
  index: "02",
  name: "Most Likely To",
  shortName: "Most Likely To",
  tagline: "Point the finger. Dodge the spotlight.",
  description:
    "Someone in the group is most likely to become famous, forget their own birthday or survive a zombie apocalypse. Vote for them.",
  tone: "coral",
  art: "mlt",
  accent: "var(--color-game-mlt)",
  accentHex: "#ffb020",
  players: "4–8 players",
  minPlayers: 4,
  maxPlayers: 8,
  duration: "~7 min",
  meta: "Social",
  rules: [
    "Vote for another player — self-votes are rejected.",
    "Votes stay hidden until the round closes.",
    "The most-voted player takes the points. Ties are shared.",
  ],
  span: "narrow",
  engine: "player-vote",
  phases: DEFAULT_PHASE_COPY,
  submissionSchema: z.object({ targetGuestId: z.uuid() }),
  icon: Sparkles,
  scoring: {
    points: [
      { label: "Most votes in the round", value: "+100" },
      { label: "Vote for a round leader", value: "+25" },
    ],
    note: "Self-votes are rejected. Ties share the leader points.",
  },
  components: { Prompt, Reveal, Preview },
};