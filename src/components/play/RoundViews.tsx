"use client";

import { Crown, RotateCcw, Share2, Trophy } from "lucide-react";
import Link from "next/link";

import { Avatar } from "@/components/ui/Avatar";
import { Confetti } from "@/components/play/Confetti";
import { StartCountdown } from "@/components/play/StartCountdown";
import { avatarIndex } from "@/config/avatars";
import { getGame, type Game } from "@/games/registry";
import { cn } from "@/lib/utils";
import type { RoomPlayer, RoomSnapshot } from "@/lib/rooms/types";

export function MatchCountdown({
  game,
  snapshot,
  remaining,
}: {
  game: Game;
  snapshot: RoomSnapshot;
  remaining: number | null;
}) {
  return (
    <div className="play-card play-card--center">
      <p className="app-eyebrow">MATCH STARTING</p>
      <StartCountdown
        remaining={remaining}
        totalSeconds={snapshot.rules.countdownSeconds}
      />
      <h2 className="play-question">{game.name} is about to begin.</h2>
      <p className="play-copy">
        {snapshot.players.length} players locked in. The first prompt drops automatically.
      </p>
    </div>
  );
}

export function PrepBreak({
  snapshot,
  countdown,
}: {
  snapshot: RoomSnapshot;
  countdown: string | null;
}) {
  return (
    <div className="play-card play-card--center">
      <p className="app-eyebrow">NEXT ROUND</p>
      <p className="play-big-clock">{countdown ?? "0:03"}</p>
      <h2 className="play-question">
        Round {Math.min(snapshot.room.currentRound + 1, snapshot.room.totalRounds)} is next.
      </h2>
      <p className="play-copy">Scores are locked in. Watch the standings climb.</p>

      <ul className="play-mini-totals">
        {[...snapshot.players]
          .sort((a, b) => b.score - a.score || b.roundWins - a.roundWins)
          .slice(0, 3)
          .map((player, index) => (
            <li key={player.guestId}>
              <span>{index + 1}</span>
              {player.nickname}
              <strong>{player.score}</strong>
            </li>
          ))}
      </ul>
    </div>
  );
}

export function RoundScoreboard({ snapshot }: { snapshot: RoomSnapshot }) {
  if (snapshot.scores.length === 0) return null;

  const rows = snapshot.scores
    .map((score) => ({
      score,
      player: snapshot.players.find((player) => player.guestId === score.guestId),
    }))
    .filter((row) => Boolean(row.player))
    .sort((a, b) => b.score.points - a.score.points);

  return (
    <section className="play-scoreboard" aria-labelledby="round-scores-title">
      <div className="play-scoreboard-head">
        <p className="app-eyebrow">ROUND {snapshot.room.currentRound} SCORES</p>
        <h3 id="round-scores-title" className="play-scoreboard-title">
          This round
        </h3>
      </div>
      <ul>
        {rows.map(({ score, player }) => (
          <li key={score.guestId} className={cn(score.won && "is-winner")}>
            <Avatar name={player!.nickname} index={avatarIndex(player!.avatar)} size="sm" />
            <span className="play-score-name">
              {player!.nickname}
              {score.won && <span className="play-win-tag">Round win</span>}
            </span>
            <span className="play-score-points">+{score.points}</span>
            <span className="play-score-total">{player!.score} total</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function FinalStandings({
  snapshot,
  onRematch,
  rematching = false,
}: {
  snapshot: RoomSnapshot;
  onRematch?: () => void;
  rematching?: boolean;
}) {
  const standings = [...snapshot.players].sort(
    (a, b) =>
      b.score - a.score ||
      b.roundWins - a.roundWins ||
      a.joinedAt.localeCompare(b.joinedAt),
  );
  const winner = standings[0];
  const tied = standings.filter((player) => player.score === winner?.score).length > 1;
  const game = getGame(snapshot.room.gameSlug);
  const roundLeader = [...standings].sort((a, b) => b.roundWins - a.roundWins)[0];
  const podium = [standings[1], standings[0], standings[2]].filter(
    (player): player is RoomPlayer => Boolean(player),
  );

  return (
    <div className="play-final">
      {winner && (
        <Confetti
          colors={[game?.accentHex ?? "#9270ff", "#c4f16b", "#ff806b", "#f4f1fa"]}
        />
      )}
      <div className="play-final-hero">
        <span className="play-trophy">
          <Trophy aria-hidden="true" className="size-7" />
        </span>
        <p className="app-eyebrow">FINAL STANDINGS</p>
        <h2 className="play-question">
          {winner ? (
            <>
              {tied ? "It ends in a tie: " : ""}
              {standings
                .filter((player) => player.score === winner.score)
                .map((player) => player.nickname)
                .join(" & ")}
              {tied ? "." : " takes it."}
            </>
          ) : (
            "Match finished."
          )}
        </h2>
        <p className="play-copy">
          {snapshot.room.totalRounds} rounds. Every point counted by the server.
        </p>
      </div>

      {podium.length > 0 && (
        <div className="play-podium" aria-hidden="true">
          {podium.map((player) => {
            const place = standings.indexOf(player) + 1;
            return (
              <div key={player.guestId} className={cn("play-podium-col", `is-place-${place}`)}>
                <Avatar name={player.nickname} index={avatarIndex(player.avatar)} size="md" />
                <span className="play-podium-name">{player.nickname}</span>
                <span className="play-podium-score">{player.score} pts</span>
                <span className="play-podium-block">{place}</span>
              </div>
            );
          })}
        </div>
      )}

      {winner && (
        <div className="play-awards">
          <span className="play-award">
            <Trophy aria-hidden="true" className="size-3.5" />
            {winner.nickname} · top score {winner.score}
          </span>
          {roundLeader && roundLeader.roundWins > 0 && (
            <span className="play-award">
              <Crown aria-hidden="true" className="size-3.5" />
              {roundLeader.nickname} · {roundLeader.roundWins}{" "}
              {roundLeader.roundWins === 1 ? "round win" : "round wins"}
            </span>
          )}
        </div>
      )}

      <ol className="play-final-list">
        {standings.map((player, index) => (
          <li key={player.guestId} className={cn(index === 0 && "is-champion")}>
            <span className="play-rank">{String(index + 1).padStart(2, "0")}</span>
            <Avatar name={player.nickname} index={avatarIndex(player.avatar)} size="md" />
            <span className="play-final-name">
              {player.nickname}
              {player.isHost && (
                <span className="room-tag room-tag--host">
                  <Crown aria-hidden="true" className="size-3" />
                  Host
                </span>
              )}
              {player.guestId === snapshot.you.guestId && <span className="room-tag">You</span>}
            </span>
            <span className="play-final-wins">
              {player.roundWins} {player.roundWins === 1 ? "round win" : "round wins"}
            </span>
            <span className="play-final-score">{player.score} pts</span>
          </li>
        ))}
      </ol>

      <div className="play-final-actions">
        {onRematch && (
          <button
            type="button"
            className="app-btn app-btn-primary app-btn-lg"
            onClick={onRematch}
            disabled={rematching}
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            {rematching ? "Setting up…" : "Play again with this crew"}
          </button>
        )}
        <Link
          href={`/results/${snapshot.room.code}`}
          className="app-btn app-btn-lime app-btn-lg"
        >
          <Share2 aria-hidden="true" className="size-4" />
          Share recap
        </Link>
        <Link
          href={`/create-room?game=${snapshot.room.gameSlug}`}
          className={cn("app-btn app-btn-lg", onRematch ? "app-btn-ghost" : "app-btn-primary")}
        >
          Start another room
        </Link>
        <Link href="/games" className="app-btn app-btn-ghost app-btn-lg">
          Browse games
        </Link>
      </div>
    </div>
  );
}

export function ClosedPlay() {
  return (
    <div className="play-card play-card--center">
      <p className="app-eyebrow">ROOM CLOSED</p>
      <h2 className="play-question">The host ended this match.</h2>
      <p className="play-copy">Nothing else happens here. Start fresh with your group.</p>
      <div className="play-final-actions">
        <Link href="/create-room" className="app-btn app-btn-primary app-btn-lg">
          Start a new room
        </Link>
        <Link href="/games" className="app-btn app-btn-ghost app-btn-lg">
          Browse games
        </Link>
      </div>
    </div>
  );
}
