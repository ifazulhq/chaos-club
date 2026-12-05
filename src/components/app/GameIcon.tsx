import { EyeOff, Sparkles, Timer, Vote } from "lucide-react";

import type { GameArt as GameArtKey, GameTone } from "@/config/games";
import { cn } from "@/lib/utils";

const ICONS = {
  wyr: Vote,
  mlt: Sparkles,
  gtf: EyeOff,
  trivia: Timer,
} as const;

export function GameIcon({
  art,
  tone,
  className,
}: {
  art: GameArtKey;
  tone: GameTone;
  className?: string;
}) {
  const Icon = ICONS[art];

  return (
    <span className={cn("app-game-icon", className)} data-tone={tone} aria-hidden="true">
      <Icon className="size-7" strokeWidth={1.6} />
    </span>
  );
}
