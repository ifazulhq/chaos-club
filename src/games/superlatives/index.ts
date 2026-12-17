import { Award } from "lucide-react";
import { z } from "zod";

import { DEFAULT_PHASE_COPY, type Game } from "@/games/types";

import { Preview } from "./Preview";
import { Prompt } from "./Prompt";
import { Reveal } from "./Reveal";

export const superlatives: Game = {
  slug: "superlatives",
  index: "06",
  name: "Superlatives",
  shortName: "Superlatives",
  tagline: "Awards night. Everyone's a nominee.",
  description:
    "Hand out the group's superlatives — most likely to become a meme, charm an upgrade or start a one-week trend. Nominate a friend and crown the winner.",
  tone: "violet",
  art: "superlatives",
  accent: "var(--color-game-superlatives)",
  accentHex: "#b6a2ff",
  players: "4–8 players",
  minPlayers: 4,
  maxPlayers: 8,
  duration: "~7 min",
  meta: "Social",
  rules: [
    "Nominate another player — self-nominations are rejected.",
    "Votes stay sealed until the round closes.",
    "The most-nominated player takes the award. Ties are shared.",
  ],
  span: "wide",
  engine: "player-vote",
  phases: DEFAULT_PHASE_COPY,
  submissionSchema: z.object({ targetGuestId: z.uuid() }),
  icon: Award,
  scoring: {
    points: [
      { label: "Most votes in the round", value: "+100" },
      { label: "Vote for a round leader", value: "+25" },
    ],
    note: "Self-nominations are rejected. Ties share the leader points.",
  },
  components: { Prompt, Reveal, Preview },
};