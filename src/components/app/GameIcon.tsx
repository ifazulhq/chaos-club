import { Vote } from "lucide-react";

import { getGameByArt, type GameArt, type GameTone } from "@/games/registry";
import { cn } from "@/lib/utils";

export function GameIcon({
  art,
  tone,
  className,
}: {
  art: GameArt;
  tone: GameTone;
  className?: string;
}) {
  const Icon = getGameByArt(art)?.icon ?? Vote;

  return (
    <span className={cn("app-game-icon", className)} data-tone={tone} aria-hidden="true">
      <Icon className="size-7" strokeWidth={1.6} />
    </span>
  );
}