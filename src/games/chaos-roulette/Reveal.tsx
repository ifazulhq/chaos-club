"use client";

import type { GuessHandler, RevealViewProps, TextGuessHandler } from "@/components/play/types";

import { RouletteBanner } from "./Banner";
import { rouletteMode } from "./modes";

type RouletteRevealProps = RevealViewProps & {
  onGuess: GuessHandler;
  onTextGuess: TextGuessHandler;
};

export function Reveal({ snapshot, phase, onGuess, onTextGuess }: RouletteRevealProps) {
  const mode = rouletteMode(snapshot.round);

  if (!mode) {
    return (
      <div className="play-card">
        <p className="play-copy">This spin is unavailable. Refreshing…</p>
      </div>
    );
  }

  const ModeReveal = mode.components.Reveal;

  return (
    <div className="roulette-round">
      <RouletteBanner mode={mode} compact />
      <ModeReveal snapshot={snapshot} phase={phase} onGuess={onGuess} onTextGuess={onTextGuess} />
    </div>
  );
}
