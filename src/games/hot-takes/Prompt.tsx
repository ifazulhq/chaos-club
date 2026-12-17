"use client";

import { Check, Lock } from "lucide-react";
import { useState } from "react";

import { hotTakesPrompt, submissionChoice } from "@/components/play/payloads";
import type { AnswerViewProps } from "@/components/play/types";
import { cn } from "@/lib/utils";

type Choice = "A" | "B";

export function Prompt({ snapshot, onAnswer }: AnswerViewProps) {
  const prompt = hotTakesPrompt(snapshot.round);
  const [selected, setSelected] = useState<Choice | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const lockedChoice = submissionChoice(snapshot.submission) ?? (done ? selected : null);

  if (!prompt) {
    return (
      <div className="play-card">
        <p className="app-eyebrow">PROMPT MISSING</p>
        <h2 className="play-question">This round didn&rsquo;t load.</h2>
        <p className="play-copy">The room is refreshing. New hot take incoming.</p>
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
      <p className="app-eyebrow">HOT TAKES</p>
      <h2 className="play-question play-question--statement">&ldquo;{prompt.prompt}&rdquo;</h2>

      <div className="wyr-options hottakes-options">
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
          Locked in. No take-backs — the room splits next.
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
          <p className="play-hint">Agree or disagree. The room votes at the same time.</p>
        </div>
      )}
    </div>
  );
}