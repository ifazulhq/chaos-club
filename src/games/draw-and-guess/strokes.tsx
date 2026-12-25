import type { DrawStroke } from "@/lib/rooms/types";

export const DRAW_COLORS = [
  { hex: "#1f2937", name: "Charcoal" },
  { hex: "#dc2626", name: "Red" },
  { hex: "#ea580c", name: "Orange" },
  { hex: "#ca8a04", name: "Gold" },
  { hex: "#16a34a", name: "Green" },
  { hex: "#2563eb", name: "Blue" },
  { hex: "#7c3aed", name: "Violet" },
  { hex: "#db2777", name: "Pink" },
] as const;

export const DRAW_WIDTHS = [
  { value: 8, name: "Thin" },
  { value: 16, name: "Medium" },
  { value: 28, name: "Thick" },
] as const;

export const DRAW_MAX_STROKES = 80;
export const DRAW_MAX_POINTS = 3000;

export function strokeColor(index: number) {
  return DRAW_COLORS[index]?.hex ?? DRAW_COLORS[0].hex;
}

export function countPoints(strokes: readonly DrawStroke[]) {
  return strokes.reduce((total, stroke) => total + stroke.p.length, 0);
}

export function WordBlanks({ length }: { length: number }) {
  const count = Math.min(Math.max(length, 1), 24);
  return (
    <span className="draw-blanks" aria-label={`${length} letters`}>
      {Array.from({ length: count }, (_, index) => (
        <i key={index} aria-hidden="true" />
      ))}
    </span>
  );
}

export function StrokeShapes({ strokes }: { strokes: readonly DrawStroke[] }) {
  return (
    <>
      {strokes.map((stroke, strokeIndex) => {
        const color = strokeColor(stroke.c);
        if (stroke.p.length === 1) {
          const [x, y] = stroke.p[0];
          return <circle key={strokeIndex} cx={x} cy={y} r={stroke.w / 2} fill={color} />;
        }
        const points = stroke.p.map(([x, y]) => `${x},${y}`).join(" ");
        return (
          <polyline
            key={strokeIndex}
            points={points}
            fill="none"
            stroke={color}
            strokeWidth={stroke.w}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      })}
    </>
  );
}

export function DrawSurface({
  strokes,
  className,
}: {
  strokes: readonly DrawStroke[];
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 1000 1000"
      className={className}
      role="img"
      aria-label="Drawing canvas"
      preserveAspectRatio="xMidYMid meet"
    >
      <StrokeShapes strokes={strokes} />
    </svg>
  );
}
