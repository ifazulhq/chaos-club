"use client";

import { Check, Lock, X } from "lucide-react";
import { useState } from "react";

import { Avatar } from "@/components/ui/Avatar";
import { avatarIndex } from "@/config/avatars";
import {
  guessTheFriendPrompt,
  submissionText,
} from "@/components/play/payloads";
import type { AnswerViewProps, GuessHandler, RevealViewProps } from "@/components/play/types";
import { cn } from "@/lib/utils";

export function GuessTheFriendRound({ snapshot, onAnswer }: AnswerViewProps) {
  const prompt = guessTheFriendPrompt(snapshot.round);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const lockedText = submissionText(snapshot.submission) ?? (done ? text.trim() : null);

  if (!prompt) {
    return (
      <div className="play-card">
        <p className="app-eyebrow">PROMPT MISSING</p>
        <h2 className="play-question">This round didn&rsquo;t load.</h2>
        <p className="play-copy">The room is refreshing. New prompt incoming.</p>
      </div>
    );
  }

  const trimmed = text.trim();

  async function lockIn() {
    if (!trimmed || busy) return;
    setBusy(true);
    const accepted = await onAnswer({ text: trimmed });
    setBusy(false);
    if (accepted) setDone(true);
  }

  return (
    <div className="play-card">
      <p className="app-eyebrow">GUESS THE FRIEND</p>
      <h2 className="play-question">{prompt.prompt}</h2>

      {lockedText ? (
        <>
          <blockquote className="gtf-sealed">&ldquo;{lockedText}&rdquo;</blockquote>
          <p className="play-locked">
            <Lock aria-hidden="true" className="size-4" />
            Your answer is sealed. Authorship stays hidden until everyone is in.
          </p>
        </>
      ) : (
        <>
          <label className="gtf-label" htmlFor="gtf-answer">
            Your answer
          </label>
          <textarea
            id="gtf-answer"
            className="gtf-textarea"
            value={text}
            onChange={(event) => setText(event.target.value.slice(0, 180))}
            placeholder="Be honest. Be specific. Be incriminating."
            rows={3}
            maxLength={180}
            disabled={busy}
          />
          <div className="gtf-meta">
            <span>{text.length}/180</span>
            <span>Answers are anonymous until the reveal.</span>
          </div>
          <div className="play-actions">
            <button
              type="button"
              className="app-btn app-btn-primary app-btn-lg"
              onClick={() => void lockIn()}
              disabled={!trimmed || busy}
            >
              {busy ? "Sealing…" : "Seal answer"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function GuessTheFriendReveal({
  snapshot,
  phase,
  onGuess,
}: RevealViewProps & { onGuess: GuessHandler }) {
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const [busyOption, setBusyOption] = useState<string | null>(null);

  const players = snapshot.players;
  const others = players.filter((player) => player.guestId !== snapshot.you.guestId);
  const guesses = new Map(snapshot.guesses.map((guess) => [guess.optionId, guess]));

  if (snapshot.options.length === 0) {
    return (
      <div className="play-card">
        <p className="app-eyebrow">NO ANSWERS</p>
        <h2 className="play-question">Nobody submitted in time.</h2>
        <p className="play-copy">The round still counts — the scoreboard will reflect the misses.</p>
      </div>
    );
  }

  async function guess(optionId: string, authorGuestId: string) {
    if (busyOption) return;
    setBusyOption(optionId);
    const accepted = await onGuess(optionId, authorGuestId);
    setBusyOption(null);
    if (accepted) setPickerFor(null);
  }

  return (
    <div className="play-card play-card--wide">
      <div className="gtf-reveal-head">
        <div>
          <p className="app-eyebrow">{phase === "scoring" ? "THE TRUTH" : "WHO SAID IT?"}</p>
          <h2 className="play-question">
            {phase === "scoring" ? "Authors exposed." : "Match the answer to the friend."}
          </h2>
        </div>
        {phase === "reveal" && (
          <span className="app-chip">
            {snapshot.guesses.length}/{snapshot.options.length} guessed
          </span>
        )}
      </div>

      <ul className="gtf-cards">
        {snapshot.options.map((option, index) => {
          const myGuess = guesses.get(option.id);
          const guessedAuthor = myGuess
            ? players.find((player) => player.guestId === myGuess.authorGuestId)
            : null;
          const actualAuthor = option.authorGuestId
            ? players.find((player) => player.guestId === option.authorGuestId)
            : null;
          const isCorrect =
            phase === "scoring" && Boolean(myGuess) && myGuess?.correct === true;
          const isWrong =
            phase === "scoring" && Boolean(myGuess) && myGuess?.correct === false;
          const showPicker = pickerFor === option.id && phase === "reveal";

          return (
            <li
              key={option.id}
              className={cn(
                "gtf-card",
                isCorrect && "is-correct",
                isWrong && "is-wrong",
              )}
            >
              <div className="gtf-card-head">
                <span className="gtf-index">{String(index + 1).padStart(2, "0")}</span>
                <p className="gtf-answer">&ldquo;{option.text}&rdquo;</p>
                {phase === "scoring" && (
                  <span className={cn("gtf-mark", isCorrect ? "is-correct" : "is-wrong")}>
                    {isCorrect ? (
                      <Check aria-hidden="true" className="size-4" />
                    ) : (
                      <X aria-hidden="true" className="size-4" />
                    )}
                  </span>
                )}
              </div>

              {phase === "scoring" ? (
                <div className="gtf-truth">
                  <span>
                    Author: <strong>{actualAuthor?.nickname ?? "Unknown"}</strong>
                  </span>
                  <span>
                    Your guess: <strong>{guessedAuthor?.nickname ?? "None"}</strong>
                  </span>
                </div>
              ) : guessedAuthor ? (
                <div className="gtf-locked">
                  <Lock aria-hidden="true" className="size-3.5" />
                  Locked in: {guessedAuthor.nickname}
                </div>
              ) : (
                <div className="gtf-guess">
                  {showPicker ? (
                    <div className="gtf-picker">
                      {others.map((player) => (
                        <button
                          key={player.guestId}
                          type="button"
                          className="gtf-pick"
                          onClick={() => void guess(option.id, player.guestId)}
                          disabled={busyOption !== null}
                        >
                          <Avatar
                            name={player.nickname}
                            index={avatarIndex(player.avatar)}
                            size="sm"
                          />
                          {player.nickname}
                        </button>
                      ))}
                      <button
                        type="button"
                        className="gtf-cancel"
                        onClick={() => setPickerFor(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="gtf-guess-btn"
                      onClick={() => setPickerFor(option.id)}
                    >
                      {busyOption === option.id ? "Locking…" : "Who said this?"}
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <p className="play-hint">
        {phase === "scoring"
          ? "150 points per correct guess. 25 every time someone nails your answer."
          : "Guesses stay private. Every answer can only be guessed once."}
      </p>
    </div>
  );
}
