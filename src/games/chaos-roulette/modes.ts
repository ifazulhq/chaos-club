import { hotTakes } from "@/games/hot-takes";
import { rapidFireTrivia } from "@/games/rapid-fire-trivia";
import { superlatives } from "@/games/superlatives";
import { wouldYouRather } from "@/games/would-you-rather";
import type { Game } from "@/games/types";
import type { RoomSnapshot } from "@/lib/rooms/types";

/** Mini-games the wheel can land on. Keys match rounds.source_slug. */
const MODES = new Map<string, Game>([
  [wouldYouRather.slug, wouldYouRather],
  [hotTakes.slug, hotTakes],
  [superlatives.slug, superlatives],
  [rapidFireTrivia.slug, rapidFireTrivia],
]);

export function rouletteMode(round: RoomSnapshot["round"]): Game | null {
  if (!round) return null;
  return MODES.get(round.sourceSlug) ?? null;
}

export const ROULETTE_MODES: readonly Game[] = [
  wouldYouRather,
  hotTakes,
  superlatives,
  rapidFireTrivia,
];
