"use client";

import { Eraser, Lock, RotateCcw, Send, Undo2 } from "lucide-react";
import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { drawPrompt, submissionStrokes } from "@/components/play/payloads";
import type { AnswerViewProps } from "@/components/play/types";
import { Avatar } from "@/components/ui/Avatar";
import { avatarIndex } from "@/config/avatars";
import type { DrawStroke } from "@/lib/rooms/types";
import { cn } from "@/lib/utils";

import {
  DRAW_COLORS,
  DRAW_MAX_POINTS,
  DRAW_MAX_STROKES,
  DRAW_WIDTHS,
  DrawSurface,
  StrokeShapes,
  WordBlanks,
  countPoints,
} from "./strokes";

const MAX_POINTS_PER_STROKE = 400;

function DrawerPrompt({
  word,
  category,
  wordLength,
  onAnswer,
}: {
  word: string | null;
  category: string;
  wordLength: number;
  onAnswer: AnswerViewProps["onAnswer"];
}) {
  const [strokes, setStrokes] = useState<DrawStroke[]>([]);
  const [color, setColor] = useState(0);
  const [width, setWidth] = useState<number>(DRAW_WIDTHS[1].value);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const boardRef = useRef<SVGSVGElement | null>(null);
  const pointerRef = useRef<number | null>(null);

  function pointFromEvent(event: ReactPointerEvent<SVGSVGElement>) {
    const board = boardRef.current;
    if (!board) return null;
    const rect = board.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const x = Math.round(
      Math.min(1000, Math.max(0, ((event.clientX - rect.left) / rect.width) * 1000)),
    );
    const y = Math.round(
      Math.min(1000, Math.max(0, ((event.clientY - rect.top) / rect.height) * 1000)),
    );
    return [x, y] as [number, number];
  }

  function handlePointerDown(event: ReactPointerEvent<SVGSVGElement>) {
    if (busy || done) return;
    const point = pointFromEvent(event);
    if (!point) return;
    event.preventDefault();
    pointerRef.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is a nicety; drawing still works without it.
    }
    setStrokes((previous) => {
      if (previous.length >= DRAW_MAX_STROKES || countPoints(previous) >= DRAW_MAX_POINTS) {
        return previous;
      }
      return [...previous, { c: color, w: width, p: [point] }];
    });
  }

  function handlePointerMove(event: ReactPointerEvent<SVGSVGElement>) {
    if (pointerRef.current !== event.pointerId) return;
    const point = pointFromEvent(event);
    if (!point) return;
    setStrokes((previous) => {
      const last = previous[previous.length - 1];
      if (!last || last.p.length >= MAX_POINTS_PER_STROKE) return previous;
      if (countPoints(previous) >= DRAW_MAX_POINTS) return previous;
      const [lastX, lastY] = last.p[last.p.length - 1];
      const dx = point[0] - lastX;
      const dy = point[1] - lastY;
      if (dx * dx + dy * dy < 49) return previous;
      return [...previous.slice(0, -1), { ...last, p: [...last.p, point] }];
    });
  }

  function endStroke(event: ReactPointerEvent<SVGSVGElement>) {
    if (pointerRef.current !== event.pointerId) return;
    pointerRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Already released.
    }
  }

  async function sendDrawing() {
    if (strokes.length === 0 || busy) return;
    setBusy(true);
    const accepted = await onAnswer({ strokes });
    setBusy(false);
    if (accepted) setDone(true);
  }

  if (done) {
    return (
      <div className="play-card play-card--wide">
        <p className="app-eyebrow">DRAW AND GUESS</p>
        <h2 className="play-question">Drawing sent.</h2>
        <div className="draw-board draw-board--static draw-board--sealed">
          <DrawSurface strokes={strokes} className="draw-svg" />
        </div>
        <p className="play-locked">
          <Lock aria-hidden="true" className="size-4" />
          Your drawing is in. The guess feed opens the moment the reveal starts.
        </p>
      </div>
    );
  }

  return (
    <div className="play-card play-card--wide">
      <div className="draw-prompt-head">
        <div>
          <p className="app-eyebrow">DRAW AND GUESS · YOUR TURN</p>
          <h2 className="play-question">
            Draw <span>{word ?? "the word"}</span>.
          </h2>
        </div>
        <div className="draw-secret">
          <span className="draw-secret-label">Secret word</span>
          <strong className="draw-secret-word">{word ?? "…"}</strong>
          <span className="draw-secret-meta">
            {category} · {wordLength} letters
          </span>
        </div>
      </div>

      <div className="draw-board">
        <svg
          ref={boardRef}
          viewBox="0 0 1000 1000"
          className={cn("draw-svg", "draw-svg--live", busy && "is-busy")}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endStroke}
          onPointerCancel={endStroke}
          role="application"
          aria-label="Drawing canvas. Drag to draw."
        >
          <StrokeShapes strokes={strokes} />
        </svg>
        {strokes.length === 0 && (
          <p className="draw-board-hint">Drag to draw. Nobody sees this until you send it.</p>
        )}
      </div>

      <div className="draw-toolbar">
        <div className="draw-tools-group" role="group" aria-label="Brush colour">
          {DRAW_COLORS.map((swatch, index) => (
            <button
              key={swatch.hex}
              type="button"
              className={cn("draw-swatch", color === index && "is-active")}
              style={{ backgroundColor: swatch.hex }}
              onClick={() => setColor(index)}
              aria-label={swatch.name}
              aria-pressed={color === index}
              disabled={busy}
            />
          ))}
        </div>
        <div className="draw-tools-group" role="group" aria-label="Brush size">
          {DRAW_WIDTHS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={cn("draw-width", width === option.value && "is-active")}
              onClick={() => setWidth(option.value)}
              aria-label={option.name}
              aria-pressed={width === option.value}
              disabled={busy}
            >
              <span
                className="draw-width-dot"
                style={{ width: option.value / 2 + 2, height: option.value / 2 + 2 }}
              />
            </button>
          ))}
        </div>
        <div className="draw-tools-group draw-tools-group--end">
          <button
            type="button"
            className="draw-tool-btn"
            onClick={() => setStrokes((previous) => previous.slice(0, -1))}
            disabled={strokes.length === 0 || busy}
          >
            <Undo2 aria-hidden="true" className="size-4" />
            Undo
          </button>
          <button
            type="button"
            className="draw-tool-btn"
            onClick={() => setStrokes([])}
            disabled={strokes.length === 0 || busy}
          >
            <Eraser aria-hidden="true" className="size-4" />
            Clear
          </button>
        </div>
      </div>

      <div className="play-actions draw-actions">
        <button
          type="button"
          className="app-btn app-btn-primary app-btn-lg"
          onClick={() => void sendDrawing()}
          disabled={strokes.length === 0 || busy}
        >
          {busy ? (
            <RotateCcw aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <Send aria-hidden="true" className="size-4" />
          )}
          {busy ? "Sending…" : "Send drawing"}
        </button>
        <p className="play-hint">
          Strokes {strokes.length}/{DRAW_MAX_STROKES}. Sending early starts the guessing phase.
        </p>
      </div>
    </div>
  );
}

export function Prompt({ snapshot, onAnswer }: AnswerViewProps) {
  const prompt = drawPrompt(snapshot.round);
  const drawerId = snapshot.round?.drawerGuestId ?? null;
  const isDrawer = drawerId === snapshot.you.guestId;
  const drawer = snapshot.players.find((player) => player.guestId === drawerId);
  const sealed = submissionStrokes(snapshot.submission);

  if (!prompt) {
    return (
      <div className="play-card">
        <p className="app-eyebrow">PROMPT MISSING</p>
        <h2 className="play-question">This round didn&rsquo;t load.</h2>
        <p className="play-copy">The room is refreshing. New prompt incoming.</p>
      </div>
    );
  }

  if (!isDrawer) {
    return (
      <div className="play-card play-card--center draw-wait">
        <Avatar
          name={drawer?.nickname ?? "Artist"}
          index={drawer ? avatarIndex(drawer.avatar) : 0}
          size="lg"
        />
        <p className="app-eyebrow">DRAW AND GUESS</p>
        <h2 className="play-question">{drawer?.nickname ?? "Someone"} is drawing…</h2>
        <div className="draw-hints">
          <span className="app-chip">{prompt.category}</span>
          <span className="app-chip">{prompt.wordLength} letters</span>
        </div>
        <WordBlanks length={prompt.wordLength} />
        <p className="play-copy">
          Guessing unlocks when the drawing lands. Get your typing fingers ready.
        </p>
      </div>
    );
  }

  if (sealed) {
    return (
      <div className="play-card play-card--wide">
        <p className="app-eyebrow">DRAW AND GUESS</p>
        <h2 className="play-question">Drawing sent.</h2>
        <div className="draw-board draw-board--static draw-board--sealed">
          <DrawSurface strokes={sealed} className="draw-svg" />
        </div>
        <p className="play-locked">
          <Lock aria-hidden="true" className="size-4" />
          Your drawing is in. The guess feed opens the moment the reveal starts.
        </p>
      </div>
    );
  }

  return (
    <DrawerPrompt
      word={prompt.word}
      category={prompt.category}
      wordLength={prompt.wordLength}
      onAnswer={onAnswer}
    />
  );
}
