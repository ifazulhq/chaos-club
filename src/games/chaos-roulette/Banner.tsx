import type { Game } from "@/games/types";
import { cn } from "@/lib/utils";

export function RouletteBanner({
  mode,
  spinning = false,
  compact = false,
}: {
  mode: Game;
  spinning?: boolean;
  compact?: boolean;
}) {
  return (
    <div
      className={cn("roulette-banner", compact && "roulette-banner--compact")}
      data-mode={mode.slug}
    >
      <span
        className={cn("roulette-wheel", spinning && "is-spinning")}
        aria-hidden="true"
      >
        <span className="roulette-wheel-disc" />
      </span>
      <span className="roulette-banner-copy">
        <span className="roulette-banner-label">
          {compact ? "Spun by the wheel" : "The wheel spun"}
        </span>
        <strong className="roulette-banner-title">{mode.name}</strong>
      </span>
      {!compact && <span className="roulette-banner-tag">{mode.tagline}</span>}
    </div>
  );
}
