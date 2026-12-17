"use client";

import { Avatar } from "@/components/ui/Avatar";
import { avatarIndex } from "@/config/avatars";
import { mostLikelyPrompt, submissionTarget, tallyCounts } from "@/components/play/payloads";
import type { RevealViewProps } from "@/components/play/types";
import { cn } from "@/lib/utils";

export function Reveal({ snapshot }: RevealViewProps) {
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
      <p className="app-eyebrow">AND THE AWARD GOES TO</p>
      <h2 className="play-question">
        {prompt ? (
          <>
            <span>{leaders.map((row) => row.player.nickname).join(" & ") || "nobody"}</span> — most
            likely to {prompt.prompt}.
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
        {myVote ? `You nominated ${myVote.nickname}.` : "You didn't get a vote in."}
        {topVotes > 0 ? ` Top tally: ${topVotes}.` : " No votes landed."}
      </p>
    </div>
  );
}