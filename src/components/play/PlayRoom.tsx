"use client";

import { ArrowLeft, LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { FormNotice } from "@/components/app/FormNotice";
import { GameIcon } from "@/components/app/GameIcon";
import { EmoteBar, EmoteLayer, type EmoteId } from "@/components/play/Emotes";
import {
  ClosedPlay,
  FinalStandings,
  MatchCountdown,
  PrepBreak,
  RoundScoreboard,
} from "@/components/play/RoundViews";
import {
  CONNECTION_LABEL,
  formatClock,
  phaseDurationMs,
  remainingMs,
  useNow,
  useRoomSync,
} from "@/components/play/sync";
import { TimerRing } from "@/components/play/TimerRing";
import { usePlayCues } from "@/components/play/usePlayCues";
import { GAMES, getGame, type Game } from "@/games/registry";
import { useEmotes } from "@/hooks/useEmotes";
import { useVisualViewport } from "@/hooks/useVisualViewport";
import { useWakeLock } from "@/hooks/useWakeLock";
import type { RoomSnapshot, RoomStatus } from "@/lib/rooms/types";
import { cn } from "@/lib/utils";

function timerLabel(status: RoomStatus, game: Game) {
  switch (status) {
    case "STARTING":
      return "Match starts in";
    case "ROUND_SUBMISSION":
      return game.phases.submissionLabel ?? "Answers close in";
    case "ROUND_REVEAL":
      return game.phases.revealLabel;
    case "ROUND_SCORING":
      return "Next round in";
    case "IN_PROGRESS":
      return "Next prompt in";
    default:
      return null;
  }
}

function stageTitle(status: RoomStatus, game: Game) {
  switch (status) {
    case "STARTING":
      return "Get ready.";
    case "ROUND_SUBMISSION":
      return game.phases.submissionTitle;
    case "ROUND_REVEAL":
      return game.phases.revealTitle;
    case "ROUND_SCORING":
      return "Round results.";
    case "IN_PROGRESS":
      return "Next round loading.";
    case "FINISHED":
      return "Match complete.";
    case "CANCELLED":
      return "Room closed.";
    default:
      return "Get ready.";
  }
}

export function PlayRoom({ initialSnapshot }: { initialSnapshot: RoomSnapshot }) {
  const router = useRouter();
  const game = getGame(initialSnapshot.room.gameSlug) ?? GAMES[0];
  const goToRoom = useCallback(
    (newCode: string) => {
      router.push(`/room/${newCode}`);
    },
    [router],
  );
  const { snapshot, clockOffset, connection, fatal, refresh, tick } = useRoomSync(
    initialSnapshot.room.code,
    initialSnapshot,
    goToRoom,
  );
  const now = useNow();

  const [error, setError] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [rematching, setRematching] = useState(false);
  const tickAtZero = useRef<string | null>(null);

  const room = snapshot.room;
  const terminal = room.status === "FINISHED" || room.status === "CANCELLED";
  const active = !fatal && !terminal;
  const remaining = remainingMs(room.deadlineAt, now, clockOffset);
  const countdown = remaining !== null ? formatClock(remaining) : null;
  const urgent = remaining !== null && remaining <= 5000;
  const label = timerLabel(room.status, game);
  const phaseTotal = phaseDurationMs(room.status, snapshot.rules);
  const youPlayer = snapshot.players.find((player) => player.guestId === snapshot.you.guestId);
  const displayRound = Math.max(room.currentRound, 1);

  usePlayCues(snapshot, remaining);
  useWakeLock(active);
  useVisualViewport();

  const { emotes, send, ready } = useEmotes(room.code, snapshot.you.guestId);
  const youNickname = youPlayer?.nickname ?? "You";

  async function rematch() {
    setRematching(true);
    setError(null);
    try {
      const response = await fetch(`/api/rooms/${room.code}/rematch`, { method: "POST" });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? "Couldn't start a rematch.");
        setRematching(false);
        return;
      }
      const data = (await response.json()) as { roomCode?: string };
      if (data.roomCode) router.push(`/room/${data.roomCode}`);
      else setRematching(false);
    } catch {
      setError("Network hiccup. Try again.");
      setRematching(false);
    }
  }

  useEffect(() => {
    if (!active || remaining !== 0) return;
    const key = `${room.stateVersion}:${room.status}`;
    if (tickAtZero.current === key) return;
    tickAtZero.current = key;
    void tick();
  }, [active, remaining, room.stateVersion, room.status, tick]);

  async function post(path: string, payload: Record<string, unknown>) {
    setError(null);
    try {
      const response = await fetch(`/api/rooms/${room.code}/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? "That didn't land. Try again.");
        if (response.status === 409 || response.status === 410) void refresh();
        return false;
      }

      await refresh();
      return true;
    } catch {
      setError("Network hiccup. The server never saw that — safe to retry.");
      return false;
    }
  }

  async function leaveMatch() {
    setLeaving(true);
    setError(null);
    try {
      const response = await fetch(`/api/rooms/${room.code}/leave`, { method: "POST" });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? "Couldn't leave the match.");
        setLeaving(false);
        setConfirmLeave(false);
        return;
      }
      router.push("/games");
      router.refresh();
    } catch {
      setError("Network error. Try again.");
      setLeaving(false);
      setConfirmLeave(false);
    }
  }

  if (fatal) {
    return (
      <div className="app-page play-page">
        <div className="room-closed">
          <p className="app-eyebrow">MATCH UNAVAILABLE</p>
          <h1 className="app-page-title">That match isn&rsquo;t yours anymore.</h1>
          <p className="app-lede">{fatal}</p>
          <div className="app-page-actions">
            <Link href="/join" className="app-btn app-btn-primary app-btn-lg">
              Join another room
            </Link>
            <Link href="/games" className="app-btn app-btn-ghost app-btn-lg">
              Browse games
            </Link>
          </div>
        </div>
      </div>
    );
  }

  function revealView(phase: "reveal" | "scoring") {
    const Reveal = game.components.Reveal;
    return (
      <Reveal
        snapshot={snapshot}
        phase={phase}
        onGuess={(optionId, authorGuestId) => post("guesses", { optionId, authorGuestId })}
        onTextGuess={(guess) => post("draw-guesses", { guess })}
      />
    );
  }

  function answerView() {
    const key = `${room.gameSlug}-${room.currentRound}`;
    const Prompt = game.components.Prompt;
    return (
      <Prompt
        key={key}
        snapshot={snapshot}
        onAnswer={(payload) => post("submissions", payload)}
      />
    );
  }

  const showStageChrome =
    room.status !== "FINISHED" && room.status !== "CANCELLED" && room.status !== "STARTING";

  return (
    <div className="app-page play-page">
      <EmoteLayer emotes={emotes} />
      <div className="room-top">
        <Link href="/games" className="app-back">
          <ArrowLeft aria-hidden="true" className="size-4" />
          Games
        </Link>

        <div className="play-top-right">
          <span
            className={cn(
              "room-conn",
              connection === "live" && "is-live",
              connection === "offline" && "is-offline",
            )}
            aria-live="polite"
          >
            <span className="live-dot" aria-hidden="true" />
            {CONNECTION_LABEL[connection]}
          </span>
          {active &&
            (confirmLeave ? (
              <span className="play-leave-confirm">
                Leave match?
                <button
                  type="button"
                  className="play-leave-yes"
                  onClick={() => void leaveMatch()}
                  disabled={leaving}
                >
                  {leaving ? "Leaving…" : "Yes"}
                </button>
                <button
                  type="button"
                  className="play-leave-no"
                  onClick={() => setConfirmLeave(false)}
                >
                  Stay
                </button>
              </span>
            ) : (
              <button
                type="button"
                className="play-leave"
                onClick={() => setConfirmLeave(true)}
              >
                <LogOut aria-hidden="true" className="size-4" />
                Leave
              </button>
            ))}
        </div>
      </div>

      <header className="play-head">
        <div className="play-head-main">
          <GameIcon art={game.art} tone={game.tone} />
          <div className="play-head-copy">
            <p className="app-eyebrow">
              {game.name.toUpperCase()} · ROUND {displayRound} OF {room.totalRounds}
              {room.status === "FINISHED" && " · COMPLETE"}
            </p>
            <h1 className="play-title">{stageTitle(room.status, game)}</h1>
          </div>
        </div>

        <div className="play-head-side">
          {youPlayer && (
            <span className="play-you">
              <span>You</span>
              <strong>{youPlayer.score} pts</strong>
            </span>
          )}
          {label && (
            <div className={cn("play-clock", urgent && "is-urgent")}>
              <TimerRing
                key={`${room.status}:${room.stateVersion}`}
                remaining={remaining}
                total={phaseTotal}
                urgent={urgent}
              />
              <span className="play-clock-copy">
                <span>{label}</span>
                <strong>{countdown ?? "--:--"}</strong>
              </span>
            </div>
          )}
        </div>
      </header>

      {showStageChrome && (
        <div className="play-progress" aria-hidden="true">
          {Array.from({ length: room.totalRounds }, (_, index) => {
            const round = index + 1;
            return (
              <span
                key={round}
                className={cn(
                  "play-dot",
                  round < displayRound && "is-done",
                  round === displayRound && room.status !== "STARTING" && "is-current",
                  round === 1 && room.status === "STARTING" && "is-current",
                )}
              />
            );
          })}
        </div>
      )}

      {error && (
        <div className="play-alert">
          <FormNotice tone="error" title="THAT DIDN'T LAND">
            <p>{error}</p>
          </FormNotice>
        </div>
      )}

      <main className="play-stage">
        {room.status === "CANCELLED" && <ClosedPlay />}

        {room.status === "FINISHED" && (
          <FinalStandings
            snapshot={snapshot}
            onRematch={snapshot.you.isHost ? rematch : undefined}
            rematching={rematching}
          />
        )}

        {room.status === "STARTING" && (
          <MatchCountdown game={game} snapshot={snapshot} remaining={remaining} />
        )}

        {room.status === "IN_PROGRESS" && (
          <PrepBreak snapshot={snapshot} countdown={countdown} />
        )}

        {room.status === "ROUND_SUBMISSION" && answerView()}

        {room.status === "ROUND_REVEAL" && revealView("reveal")}

        {room.status === "ROUND_SCORING" && (
          <div className="play-scoring">
            {revealView("scoring")}
            <RoundScoreboard snapshot={snapshot} />
          </div>
        )}

        {room.status === "WAITING" && (
          <div className="play-card play-card--center">
            <p className="play-copy">This match hasn&rsquo;t started yet.</p>
            <Link href={`/room/${room.code}`} className="app-btn app-btn-primary">
              Back to the lobby
            </Link>
          </div>
        )}
      </main>

      {active && <EmoteBar ready={ready} onSend={(id: EmoteId) => void send(id, youNickname)} />}
    </div>
  );
}
