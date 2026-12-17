"use client";

import { Lock } from "lucide-react";
import { useState } from "react";

import { guessTheFriendPrompt, submissionText } from "@/components/play/payloads";
import type { AnswerViewProps } from "@/components/play/types";

export function Prompt({ snapshot, onAnswer }: AnswerViewProps) {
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