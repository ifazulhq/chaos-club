import { hotTakes } from "@/games/hot-takes";
import { rapidFireTrivia } from "@/games/rapid-fire-trivia";
import { superlatives } from "@/games/superlatives";
import { wouldYouRather } from "@/games/would-you-rather";
import type { Game } from "@/games/types";
import type { RoomSnapshot } from "@/lib/rooms/types";

let modes: Map<string, Game> | null = null;

// Built lazily: the registry and game components import each other, so reading
// a game's properties at module-eval time can hit the TDZ in bundled builds.
function modeIndex(): Map<string, Game> {
  modes ??= new Map<string, Game>([
    [wouldYouRather.slug, wouldYouRather],
    [hotTakes.slug, hotTakes],
    [superlatives.slug, superlatives],
    [rapidFireTrivia.slug, rapidFireTrivia],
  ]);
  return modes;
}

/** Mini-games the wheel can land on. Keys match rounds.source_slug. */
export function rouletteMode(round: RoomSnapshot["round"]): Game | null {
  if (!round) return null;
  return modeIndex().get(round.sourceSlug) ?? null;
}
