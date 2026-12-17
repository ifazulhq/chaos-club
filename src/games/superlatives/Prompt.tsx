"use client";

import { Check, Lock } from "lucide-react";
import { useState } from "react";

import { Avatar } from "@/components/ui/Avatar";
import { avatarIndex } from "@/config/avatars";
import { mostLikelyPrompt, submissionTarget } from "@/components/play/payloads";
import type { AnswerViewProps } from "@/components/play/types";
import { cn } from "@/lib/utils";

export function Prompt({ snapshot, onAnswer }: AnswerViewProps) {
  const prompt = mostLikelyPrompt(snapshot.round);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const lockedTarget = submissionTarget(snapshot.submission) ?? (done ? selected : null);

  if (!prompt) {
    return (
      <div className="play-card">
        <p className="app-eyebrow">PROMPT MISSING</p>
        <h2 className="play-question">This round didn&rsquo;t load.</h2>
        <p className="play-copy">The room is refreshing. New award incoming.</p>
      </div>
    );
  }

  const others = snapshot.players.filter((player) => player.guestId !== snapshot.you.guestId);
  const lockedPlayer = lockedTarget
    ? snapshot.players.find((player) => player.guestId === lockedTarget)
    : null;

  async function lockIn() {
    if (!selected || busy) return;
    setBusy(true);
    const accepted = await onAnswer({ targetGuestId: selected });
    setBusy(false);
    if (accepted) setDone(true);
  }

  return (
    <div className="play-card">
      <p className="app-eyebrow">SUPERLATIVES · AWARDS NIGHT</p>
      <h2 className="play-question">
        Who is most likely to <span>{prompt.prompt}</span>?
      </h2>

      <div className="mlt-grid">
        {others.map((player) => (
          <button
            key={player.guestId}
            type="button"
            className={cn(
              "mlt-player",
              selected === player.guestId && !lockedTarget && "is-selected",
              lockedTarget === player.guestId && "is-locked",
            )}
            onClick={() => setSelected(player.guestId)}
            disabled={Boolean(lockedTarget) || busy}
            aria-pressed={selected === player.guestId}
          >
            <Avatar name={player.nickname} index={avatarIndex(player.avatar)} size="md" />
            <span className="mlt-name">{player.nickname}</span>
            {lockedTarget === player.guestId && <Check aria-hidden="true" className="size-4" />}
          </button>
        ))}
      </div>

      {lockedTarget ? (
        <p className="play-locked">
          <Lock aria-hidden="true" className="size-4" />
          {lockedPlayer ? `You nominated ${lockedPlayer.nickname}.` : "Vote locked."} Sealed until
          the reveal.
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
          <p className="play-hint">Self-nominations don&rsquo;t count. Your pick stays hidden.</p>
        </div>
      )}
    </div>
  );
}