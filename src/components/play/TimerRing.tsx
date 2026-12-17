import { cn } from "@/lib/utils";

const SIZE = 44;
const STROKE = 3;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function TimerRing({
  remaining,
  total,
  urgent,
}: {
  remaining: number | null;
  total: number | null;
  urgent: boolean;
}) {
  const fraction =
    remaining !== null && total !== null && total > 0
      ? Math.min(1, Math.max(0, remaining / total))
      : 0;

  return (
    <span className={cn("play-ring", urgent && "is-urgent")} aria-hidden="true">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE} height={SIZE} focusable="false">
        <circle className="play-ring-track" cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} />
        <circle
          className="play-ring-value"
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
        />
      </svg>
    </span>
  );
}