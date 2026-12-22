"use client";

import type { AnswerViewProps } from "@/components/play/types";

import { RouletteBanner } from "./Banner";
import { rouletteMode } from "./modes";

export function Prompt({ snapshot, onAnswer }: AnswerViewProps) {
  const mode = rouletteMode(snapshot.round);

  if (!mode) {
    return (
      <div className="play-card">
        <p className="app-eyebrow">WHEEL JAMMED</p>
        <h2 className="play-question">This spin didn&rsquo;t land.</h2>
        <p className="play-copy">The room is refreshing. The next mini-game is on its way.</p>
      </div>
    );
  }

  const ModePrompt = mode.components.Prompt;

  return (
    <div className="roulette-round">
      <RouletteBanner mode={mode} spinning />
      <ModePrompt snapshot={snapshot} onAnswer={onAnswer} />
    </div>
  );
}
