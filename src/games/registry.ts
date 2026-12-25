import { chaosRoulette } from "@/games/chaos-roulette";
import { drawAndGuess } from "@/games/draw-and-guess";
import { guessTheFriend } from "@/games/guess-the-friend";
import { hotTakes } from "@/games/hot-takes";
import { mostLikelyTo } from "@/games/most-likely-to";
import { rapidFireTrivia } from "@/games/rapid-fire-trivia";
import { superlatives } from "@/games/superlatives";
import { wouldYouRather } from "@/games/would-you-rather";
import type { Game, GameSlug } from "@/games/types";

/**
 * Single source of truth for the lineup. Adding a game means dropping a folder
 * under src/games/<slug> and adding one entry here (plus its slug in GAME_SLUGS).
 * Every consumer — landing cards, create-room selector, room renderer, validation
 * and the OG image — maps over this registry.
 */
export const GAMES: readonly Game[] = [
  wouldYouRather,
  mostLikelyTo,
  guessTheFriend,
  rapidFireTrivia,
  hotTakes,
  superlatives,
  drawAndGuess,
  chaosRoulette,
];

const BY_SLUG = new Map<string, Game>(GAMES.map((game) => [game.slug, game]));
const BY_ART = new Map<string, Game>(GAMES.map((game) => [game.art, game]));

export function getGame(slug: string): Game | undefined {
  return BY_SLUG.get(slug);
}

export function getGameByArt(art: string): Game | undefined {
  return BY_ART.get(art);
}

export function requireGame(slug: GameSlug): Game {
  const game = BY_SLUG.get(slug);
  if (!game) throw new Error(`Unknown game slug: ${slug}`);
  return game;
}

export const GAME_COUNT = GAMES.length;
export const GAME_COUNT_PADDED = String(GAME_COUNT).padStart(2, "0");

const NUMBER_WORDS = [
  "Zero", "One", "Two", "Three", "Four", "Five", "Six",
  "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
];
export const GAME_COUNT_WORD = NUMBER_WORDS[GAME_COUNT] ?? String(GAME_COUNT);

export { GAME_SLUGS } from "@/games/types";
export type {
  Game,
  GameArt,
  GameEngine,
  GamePhaseCopy,
  GameScoring,
  GameSlug,
  GameTone,
} from "@/games/types";