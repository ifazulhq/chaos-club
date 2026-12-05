"use client";

import { Check, Lock } from "lucide-react";
import { useState } from "react";

import { wouldYouRatherPrompt, submissionChoice, tallyCounts } from "@/components/play/payloads";
import type { AnswerViewProps, RevealViewProps } from "@/components/play/types";
import { cn } from "@/lib/utils";

type Choice = "A" | "B";

export function WouldYouRatherRound({ snapshot, onAnswer }: AnswerViewProps) {
  const prompt = wouldYouRatherPrompt(snapshot.round);
  const [selected, setSelected] = useState<Choice | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const lockedChoice = submissionChoice(snapshot.submission) ?? (done ? selected : null);

  if (!prompt) {
    return (
      <div className="play-card">
        <p className="app-eyebrow">PROMPT MISSING</p>
        <h2 className="play-question">This round didn&rsquo;t load.</h2>
        <p className="play-copy">The room is refreshing. New prompt incoming.</p>
      </div>
    );
  }

  async function lockIn() {
    if (!selected || busy) return;
    setBusy(true);
    const accepted = await onAnswer({ choice: selected });
    setBusy(false);
    if (accepted) setDone(true);
  }

  const options: Array<{ key: Choice; text: string }> = [
    { key: "A", text: prompt.optionA },
    { key: "B", text: prompt.optionB },
  ];

  return (
    <div className="play-card">
      <p className="app-eyebrow">WOULD YOU RATHER</p>
      <h2 className="play-question">Pick your poison.</h2>

      <div className="wyr-options">
        {options.map((option) => {
          const isLocked = lockedChoice === option.key;
          return (
            <button
              key={option.key}
              type="button"
              className={cn(
                "wyr-option",
                selected === option.key && !lockedChoice && "is-selected",
                isLocked && "is-locked",
              )}
              onClick={() => setSelected(option.key)}
              disabled={Boolean(lockedChoice) || busy}
              aria-pressed={selected === option.key}
            >
              <span className="wyr-letter">{option.key}</span>
              <span className="wyr-text">{option.text}</span>
              {isLocked && <Check aria-hidden="true" className="size-5" />}
            </button>
          );
        })}
      </div>

      {lockedChoice ? (
        <p className="play-locked">
          <Lock aria-hidden="true" className="size-4" />
          Locked in. No take-backs — the reveal is next.
        </p>
      ) : (
        <div className="play-actions">
          <button
            type="button"
            className="app-btn app-btn-primary app-btn-lg"
            onClick={() => void lockIn()}
            disabled={!selected || busy}
          >
            {busy ? "Locking in…" : "Lock in"}
          </button>
          <p className="play-hint">One choice. The room votes at the same time.</p>
        </div>
      )}
    </div>
  );
}

export function WouldYouRatherReveal({ snapshot }: RevealViewProps) {
  const prompt = wouldYouRatherPrompt(snapshot.round);
  const tally = tallyCounts(snapshot.tally);
  const a = tally.A ?? 0;
  const b = tally.B ?? 0;
  const total = a + b;
  const pctA = total > 0 ? Math.round((a / total) * 100) : 0;
  const pctB = total > 0 ? 100 - pctA : 0;
  const majority = a === b ? null : a > b ? "A" : "B";
  const mine = submissionChoice(snapshot.submission);

  if (!prompt) {
    return (
      <div className="play-card">
        <p className="play-copy">This round&rsquo;s prompt is unavailable. Refreshing…</p>
      </div>
    );
  }

  const sides: Array<{ key: "A" | "B"; text: string; count: number; pct: number }> = [
    { key: "A", text: prompt.optionA, count: a, pct: pctA },
    { key: "B", text: prompt.optionB, count: b, pct: pctB },
  ];

  return (
    <div className="play-card">
      <p className="app-eyebrow">THE ROOM SPLIT</p>
      <h2 className="play-question">
        {majority === null ? "Dead heat." : `The room went with ${majority}.`}
      </h2>

      <div className="wyr-reveal">
        {sides.map((side) => (
          <div
            key={side.key}
            className={cn(
              "wyr-result",
              majority === side.key && "is-majority",
              mine === side.key && "is-mine",
            )}
          >
            <div className="wyr-result-head">
              <span className="wyr-letter">{side.key}</span>
              <span className="wyr-text">{side.text}</span>
              <span className="wyr-count">
                {side.count} {side.count === 1 ? "vote" : "votes"} · {side.pct}%
              </span>
            </div>
            <div className="wyr-bar" aria-hidden="true">
              <span style={{ width: `${side.pct}%` }} />
            </div>
            {mine === side.key && <p className="wyr-flag">Your pick</p>}
          </div>
        ))}
      </div>

      <p className="play-hint">
        {total} {total === 1 ? "vote" : "votes"} counted.
        {majority && mine === majority ? " You backed the majority — bonus points." : ""}
      </p>
    </div>
  );
}
