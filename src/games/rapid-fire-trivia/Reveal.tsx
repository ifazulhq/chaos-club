"use client";

import { Check, X } from "lucide-react";

import { submissionChoiceIndex, triviaQuestion } from "@/components/play/payloads";
import type { RevealViewProps } from "@/components/play/types";
import { cn } from "@/lib/utils";

const LETTERS = ["A", "B", "C", "D"];

export function Reveal({ snapshot }: RevealViewProps) {
  const question = triviaQuestion(snapshot.round);
  const mine = submissionChoiceIndex(snapshot.submission);

  if (!question) {
    return (
      <div className="play-card">
        <p className="play-copy">This question is unavailable. Refreshing…</p>
      </div>
    );
  }

  const correct = question.correctIndex;
  const gotIt = correct !== null && mine === correct;

  return (
    <div className="play-card">
      <p className="app-eyebrow">THE ANSWER</p>
      <h2 className="play-question">{question.question}</h2>

      <div className="trivia-choices trivia-choices--reveal">
        {question.choices.map((choice, index) => {
          const isCorrect = correct === index;
          const isMine = mine === index;
          return (
            <div
              key={choice}
              className={cn(
                "trivia-choice",
                "is-static",
                isCorrect && "is-correct",
                isMine && !isCorrect && "is-wrong",
                isMine && "is-mine",
              )}
            >
              <span className="trivia-letter">{LETTERS[index] ?? index + 1}</span>
              <span className="trivia-text">{choice}</span>
              {isCorrect && <Check aria-hidden="true" className="size-4" />}
              {isMine && !isCorrect && <X aria-hidden="true" className="size-4" />}
              {isMine && <span className="trivia-flag">Your pick</span>}
            </div>
          );
        })}
      </div>

      <p className="play-hint">
        {correct === null
          ? "The server hasn't flipped the answer yet."
          : gotIt
            ? "Correct — the speed bonus is on the scoreboard."
            : "Not this time. The room moves on."}
      </p>
    </div>
  );
}