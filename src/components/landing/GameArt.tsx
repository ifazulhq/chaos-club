import type { Game } from "@/games/registry";

export function GameArt({ game }: { game: Game }) {
  const Preview = game.components.Preview;
  return <Preview />;
}