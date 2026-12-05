"use client";

import { Check, Lock } from "lucide-react";
import { useState } from "react";

import { Avatar } from "@/components/ui/Avatar";
import { avatarIndex } from "@/config/avatars";
import { mostLikelyPrompt, submissionTarget, tallyCounts } from "@/components/play/payloads";
import type { AnswerViewProps, RevealViewProps } from "@/components/play/types";
import { cn } from "@/lib/utils";

export function MostLikelyToRound({ snapshot, onAnswer }: AnswerViewProps) {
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
        <p className="play-copy">The room is refreshing. New prompt incoming.</p>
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
      <p className="app-eyebrow">MOST LIKELY TO</p>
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
          {lockedPlayer ? `You pointed at ${lockedPlayer.nickname}.` : "Vote locked."} Sealed until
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
          <p className="play-hint">Self-votes don&rsquo;t count. Your pick stays hidden.</p>
        </div>
      )}
    </div>
  );
}

export function MostLikelyToReveal({ snapshot }: RevealViewProps) {
  const prompt = mostLikelyPrompt(snapshot.round);
  const tally = tallyCounts(snapshot.tally);
  const mine = submissionTarget(snapshot.submission);

  const rows = snapshot.players
    .map((player) => ({ player, votes: tally[player.guestId] ?? 0 }))
    .sort((a, b) => b.votes - a.votes || a.player.joinedAt.localeCompare(b.player.joinedAt));

  const topVotes = rows.length > 0 ? rows[0].votes : 0;
  const leaders = rows.filter((row) => row.votes === topVotes && topVotes > 0);
  const maxVotes = Math.max(1, ...rows.map((row) => row.votes));
  const myVote = mine ? snapshot.players.find((player) => player.guestId === mine) : null;

  return (
    <div className="play-card">
      <p className="app-eyebrow">THE VERDICT</p>
      <h2 className="play-question">
        {prompt ? (
          <>
            The room says <span>{leaders.map((row) => row.player.nickname).join(" & ") || "nobody"}</span>.
          </>
        ) : (
          "The votes are in."
        )}
      </h2>

      <ul className="mlt-tally">
        {rows.map((row) => (
          <li
            key={row.player.guestId}
            className={cn("mlt-tally-row", leaders.some((lead) => lead.player.guestId === row.player.guestId) && "is-top")}
          >
            <Avatar
              name={row.player.nickname}
              index={avatarIndex(row.player.avatar)}
              size="sm"
            />
            <div className="mlt-tally-body">
              <div className="mlt-tally-head">
                <span>{row.player.nickname}</span>
                <span>
                  {row.votes} {row.votes === 1 ? "vote" : "votes"}
                </span>
              </div>
              <div className="mlt-bar" aria-hidden="true">
                <span style={{ width: `${(row.votes / maxVotes) * 100}%` }} />
              </div>
            </div>
            {mine === row.player.guestId && <span className="mlt-flag">Your vote</span>}
          </li>
        ))}
      </ul>

      <p className="play-hint">
        {myVote ? `You voted for ${myVote.nickname}.` : "You didn't get a vote in."}
        {topVotes > 0 ? ` Top tally: ${topVotes}.` : " No votes landed."}
      </p>
    </div>
  );
}
