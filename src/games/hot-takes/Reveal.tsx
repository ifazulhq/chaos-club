"use client";

import { hotTakesPrompt, submissionChoice, tallyCounts } from "@/components/play/payloads";
import type { RevealViewProps } from "@/components/play/types";
import { cn } from "@/lib/utils";

export function Reveal({ snapshot }: RevealViewProps) {
  const prompt = hotTakesPrompt(snapshot.round);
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
        <p className="play-copy">This round&rsquo;s hot take is unavailable. Refreshing…</p>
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
      <h2 className="play-question play-question--statement">&ldquo;{prompt.prompt}&rdquo;</h2>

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
        {majority === null
          ? " Dead heat — no prediction bonus."
          : mine === majority
            ? " You backed the majority — bonus points."
            : " The room disagreed with you."}
      </p>
    </div>
  );
}