"use client";

import { Check, Lock } from "lucide-react";
import { useState } from "react";

import { submissionChoiceIndex, triviaQuestion } from "@/components/play/payloads";
import type { AnswerViewProps } from "@/components/play/types";
import { cn } from "@/lib/utils";

const LETTERS = ["A", "B", "C", "D"];

export function Prompt({ snapshot, onAnswer }: AnswerViewProps) {
  const question = triviaQuestion(snapshot.round);
  const [selected, setSelected] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const lockedChoice = submissionChoiceIndex(snapshot.submission) ?? (done ? selected : null);

  if (!question) {
    return (
      <div className="play-card">
        <p className="app-eyebrow">QUESTION MISSING</p>
        <h2 className="play-question">This round didn&rsquo;t load.</h2>
        <p className="play-copy">The room is refreshing. New question incoming.</p>
      </div>
    );
  }

  async function lockIn() {
    if (selected === null || busy) return;
    setBusy(true);
    const accepted = await onAnswer({ choiceIndex: selected });
    setBusy(false);
    if (accepted) setDone(true);
  }

  return (
    <div className="play-card">
      <p className="app-eyebrow">RAPID FIRE TRIVIA</p>
      <h2 className="play-question">{question.question}</h2>

      <div className="trivia-choices">
        {question.choices.map((choice, index) => {
          const isLocked = lockedChoice === index;
          return (
            <button
              key={choice}
              type="button"
              className={cn(
                "trivia-choice",
                selected === index && !lockedChoice && "is-selected",
                isLocked && "is-locked",
              )}
              onClick={() => setSelected(index)}
              disabled={Boolean(lockedChoice) || busy}
              aria-pressed={selected === index}
            >
              <span className="trivia-letter">{LETTERS[index] ?? index + 1}</span>
              <span className="trivia-text">{choice}</span>
              {isLocked && <Check aria-hidden="true" className="size-4" />}
            </button>
          );
        })}
      </div>

      {lockedChoice !== null ? (
        <p className="play-locked">
          <Lock aria-hidden="true" className="size-4" />
          Answer locked. The correct one lands at the reveal.
        </p>
      ) : (
        <div className="play-actions">
          <button
            type="button"
            className="app-btn app-btn-primary app-btn-lg"
            onClick={() => void lockIn()}
            disabled={selected === null || busy}
          >
            {busy ? "Locking in…" : "Lock in"}
          </button>
          <p className="play-hint">Correct answers score. Faster answers score more.</p>
        </div>
      )}
    </div>
  );
}