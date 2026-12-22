"use client";

import { Check, PartyPopper, Send, X } from "lucide-react";
import { useState, type FormEvent } from "react";

import { drawPrompt } from "@/components/play/payloads";
import type {
  GuessHandler,
  RevealViewProps,
  TextGuessHandler,
} from "@/components/play/types";
import { Avatar } from "@/components/ui/Avatar";
import { avatarIndex } from "@/config/avatars";
import { cn } from "@/lib/utils";

import { DrawSurface, WordBlanks } from "./strokes";

type DrawRevealProps = RevealViewProps & {
  onGuess: GuessHandler;
  onTextGuess: TextGuessHandler;
};

export function Reveal({ snapshot, phase, onTextGuess }: DrawRevealProps) {
  const [guess, setGuess] = useState("");
  const [busy, setBusy] = useState(false);

  const prompt = drawPrompt(snapshot.round);
  const drawing = snapshot.drawing ?? [];
  const guesses = snapshot.textGuesses;
  const players = snapshot.players;
  const drawerId = snapshot.round?.drawerGuestId ?? null;
  const isDrawer = drawerId === snapshot.you.guestId;
  const drawer = players.find((player) => player.guestId === drawerId);
  const guessers = players.filter((player) => player.guestId !== drawerId);
  const solvedIds = new Set(
    guesses.filter((item) => item.correct).map((item) => item.guesserGuestId),
  );
  const solvedCount = guessers.filter((player) => solvedIds.has(player.guestId)).length;
  const solvedMine = solvedIds.has(snapshot.you.guestId);

  if (!prompt) {
    return (
      <div className="play-card">
        <p className="play-copy">This round is unavailable. Refreshing…</p>
      </div>
    );
  }

  const word = prompt.word;

  async function submitGuess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = guess.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    const accepted = await onTextGuess(trimmed);
    setBusy(false);
    if (accepted) setGuess("");
  }

  return (
    <div className="play-card play-card--wide">
      <div className="gtf-reveal-head">
        <div>
          <p className="app-eyebrow">
            {phase === "scoring" ? "THE BIG REVEAL" : "DRAW AND GUESS"}
          </p>
          <h2 className="play-question">
            {phase === "scoring" ? (
              word ? (
                <>
                  It was <span>{word}</span>.
                </>
              ) : (
                "Round over."
              )
            ) : isDrawer ? (
              "They’re guessing…"
            ) : solvedMine ? (
              "You got it!"
            ) : (
              "What is it?"
            )}
          </h2>
        </div>
        <span className="app-chip">
          {phase === "scoring" ? prompt.category : `${solvedCount}/${guessers.length} solved`}
        </span>
      </div>

      <div className="draw-reveal-grid">
        <div className="draw-board draw-board--static">
          {drawing.length > 0 ? (
            <DrawSurface strokes={drawing} className="draw-svg" />
          ) : (
            <p className="draw-empty">No drawing was sent this round.</p>
          )}
        </div>

        <div className="draw-side">
          <div className="draw-wordbar">
            {word ? (
              <strong className="draw-word">{word}</strong>
            ) : (
              <WordBlanks length={prompt.wordLength} />
            )}
            <span className="draw-word-meta">
              {prompt.category} · {prompt.wordLength} letters
              {drawer ? ` · drawn by ${drawer.nickname}` : ""}
            </span>
          </div>

          {phase === "reveal" && !isDrawer && solvedMine && (
            <p className="draw-solved">
              <PartyPopper aria-hidden="true" className="size-4" />
              You cracked it. Sit tight while the others catch up.
            </p>
          )}

          {phase === "reveal" && !isDrawer && !solvedMine && (
            <form className="draw-guess-form" onSubmit={(event) => void submitGuess(event)}>
              <label className="sr-only" htmlFor="draw-guess-input">
                Your guess
              </label>
              <input
                id="draw-guess-input"
                className="draw-guess-input"
                value={guess}
                onChange={(event) => setGuess(event.target.value.slice(0, 40))}
                placeholder="Type your guess…"
                maxLength={40}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                disabled={busy}
              />
              <button
                type="submit"
                className="app-btn app-btn-primary draw-send"
                disabled={!guess.trim() || busy}
              >
                <Send aria-hidden="true" className="size-4" />
                {busy ? "Sending…" : "Guess"}
              </button>
            </form>
          )}

          {phase === "reveal" && isDrawer && (
            <p className="draw-artist-note">
              You&rsquo;re the artist this round. Watch the guesses roll in — the word stays
              hidden from guessers until scoring.
            </p>
          )}

          <div className="draw-feed-head">
            <span className="app-eyebrow">GUESS FEED</span>
            <span className="draw-feed-count">
              {guesses.length} {guesses.length === 1 ? "guess" : "guesses"}
            </span>
          </div>

          {guesses.length === 0 ? (
            <p className="draw-feed-empty">
              No guesses yet{phase === "reveal" ? " — be the first." : "."}
            </p>
          ) : (
            <ul className="draw-feed">
              {guesses.map((item, index) => {
                const player = players.find(
                  (candidate) => candidate.guestId === item.guesserGuestId,
                );
                const name = player?.nickname ?? "Player";
                return (
                  <li
                    key={`${item.guesserGuestId}-${item.createdAt}-${index}`}
                    className={cn("draw-feed-item", item.correct && "is-correct")}
                  >
                    <Avatar
                      name={name}
                      index={player ? avatarIndex(player.avatar) : 0}
                      size="sm"
                    />
                    <span className="draw-feed-name">{name}</span>
                    <span className="draw-feed-text">{item.text}</span>
                    {item.correct ? (
                      <Check aria-label="Correct" className="draw-feed-mark is-correct" />
                    ) : (
                      <X aria-label="Not quite" className="draw-feed-mark is-wrong" />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <p className="play-hint draw-foot-hint">
        {phase === "scoring"
          ? "100 points per correct guess plus a speed bonus. The artist banks 50 for every solver."
          : "Correct guesses score 100 plus a speed bonus. The artist earns 50 per solver."}
      </p>
    </div>
  );
}
