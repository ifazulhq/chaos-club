export type SafeBox = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};

export type Point = {
  x: number;
  y: number;
};

const SAFE_CLEARANCE_PX = 22;
const MAX_NUDGE_DISTANCE_PX = 112;

function clamp(value: number, min: number, max: number) {
  if (max <= min) return min;
  return Math.min(Math.max(value, min), max);
}

function rectsOverlap(a: SafeBox, b: SafeBox) {
  return (
    a.left < b.right &&
    a.right > b.left &&
    a.top < b.bottom &&
    a.bottom > b.top
  );
}

function boxForCenter(x: number, y: number, halfW: number, halfH: number): SafeBox {
  return {
    left: x - halfW,
    top: y - halfH,
    right: x + halfW,
    bottom: y + halfH,
  };
}

function overlapsAnySafeBox(
  x: number,
  y: number,
  halfW: number,
  halfH: number,
  safeBoxes: readonly SafeBox[],
) {
  const candidate = boxForCenter(x, y, halfW, halfH);
  return safeBoxes.some((safe) => rectsOverlap(candidate, safe));
}

export function distanceBetween(a: Point, b: Point) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/**
 * Resolves a trail card center inside container bounds while steering clear of
 * protected text, controls, and navigation boxes. Returns null when no clean
 * non-overlapping placement exists near the cursor.
 */
export function resolveTrailPosition(params: {
  rawX: number;
  rawY: number;
  containerWidth: number;
  containerHeight: number;
  cardWidth: number;
  cardHeight: number;
  edgePad?: number;
  safeBoxes: readonly SafeBox[];
}): Point | null {
  const {
    rawX,
    rawY,
    containerWidth,
    containerHeight,
    cardWidth,
    cardHeight,
    edgePad = 18,
    safeBoxes,
  } = params;

  const halfW = cardWidth / 2;
  const halfH = cardHeight / 2;
  const minX = edgePad + halfW;
  const maxX = containerWidth - edgePad - halfW;
  const minY = edgePad + halfH;
  const maxY = containerHeight - edgePad - halfH;

  if (maxX < minX || maxY < minY) return null;

  const baseX = clamp(rawX, minX, maxX);
  const baseY = clamp(rawY, minY, maxY);

  const paddedSafe = safeBoxes.map((box) => ({
    left: box.left - SAFE_CLEARANCE_PX,
    top: box.top - SAFE_CLEARANCE_PX,
    right: box.right + SAFE_CLEARANCE_PX,
    bottom: box.bottom + SAFE_CLEARANCE_PX,
  }));

  const blocker = paddedSafe.find((box) =>
    rectsOverlap(boxForCenter(baseX, baseY, halfW, halfH), box),
  );

  if (!blocker) {
    return { x: baseX, y: baseY };
  }

  // Try minimal nudges to each edge of the blocking safe box so fast passes
  // near copy or buttons still feel continuous without covering them.
  const candidates: Point[] = [
    { x: clamp(blocker.right + halfW, minX, maxX), y: baseY },
    { x: clamp(blocker.left - halfW, minX, maxX), y: baseY },
    { x: baseX, y: clamp(blocker.bottom + halfH, minY, maxY) },
    { x: baseX, y: clamp(blocker.top - halfH, minY, maxY) },
  ];

  let best: Point | null = null;
  let bestDist = Infinity;

  for (const candidate of candidates) {
    const dist = distanceBetween({ x: baseX, y: baseY }, candidate);
    if (dist > MAX_NUDGE_DISTANCE_PX) continue;
    if (overlapsAnySafeBox(candidate.x, candidate.y, halfW, halfH, paddedSafe)) {
      continue;
    }
    if (dist < bestDist) {
      bestDist = dist;
      best = candidate;
    }
  }

  return best;
}
