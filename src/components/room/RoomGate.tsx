"use client";

import { ArrowRight, LoaderCircle, Lock, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { FormNotice } from "@/components/app/FormNotice";
import { GameIcon } from "@/components/app/GameIcon";
import { getGame } from "@/games/registry";
import type { RoomGate } from "@/lib/rooms/types";

type GateState = {
  title: string;
  copy: string;
  canJoin: boolean;
};

function gateState(gate: RoomGate): GateState {
  if (gate.status === "CANCELLED") {
    return {
      title: "This room was closed.",
      copy: `${gate.hostNickname} ended the room. Start a fresh one when the group is ready.`,
      canJoin: false,
    };
  }

  if (gate.status === "FINISHED") {
    return {
      title: "This match already finished.",
      copy: "The final scores are locked. Nothing more to join here.",
      canJoin: false,
    };
  }

  if (gate.expired) {
    return {
      title: "This room timed out.",
      copy: "Nobody joined in time, so the server closed it.",
      canJoin: false,
    };
  }

  if (gate.status !== "WAITING") {
    return {
      title: "This match is already underway.",
      copy: "You can join once a room is waiting in the lobby — not mid-match.",
      canJoin: false,
    };
  }

  if (gate.playerCount >= gate.maxPlayers) {
    return {
      title: "This room is full.",
      copy: `All ${gate.maxPlayers} seats are taken. Ask the host to make room, or start your own.`,
      canJoin: false,
    };
  }

  return {
    title: "You're one tap from the room.",
    copy: `${gate.hostNickname} is hosting. Your guest profile is already set — confirm and jump in.`,
    canJoin: true,
  };
}

export function RoomGate({ gate }: { gate: RoomGate }) {
  const router = useRouter();
  const game = getGame(gate.gameSlug);
  const state = gateState(gate);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ tone: "warn" | "error"; title: string; message: string } | null>(
    null,
  );

  async function join() {
    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/rooms/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: gate.code }),
      });
      const data = (await response.json().catch(() => null)) as {
        roomCode?: string;
        error?: string;
      } | null;

      if (response.ok && data?.roomCode) {
        router.push(`/room/${data.roomCode}`);
        router.refresh();
        return;
      }

      if (response.status === 503) {
        setError({
          tone: "warn",
          title: "ROOMS AREN'T LIVE YET",
          message: data?.error ?? "The game server isn't connected.",
        });
      } else {
        setError({
          tone: "error",
          title: "COULDN'T JOIN",
          message: data?.error ?? "Something went wrong. Try again.",
        });
      }
      setPending(false);
    } catch {
      setError({
        tone: "error",
        title: "NETWORK ERROR",
        message: "Check your connection and try again.",
      });
      setPending(false);
    }
  }

  return (
    <div className="app-page room-page">
      <div className="room-closed">
        <div className="room-gate-head">
          {game && <GameIcon art={game.art} tone={game.tone} />}
          <div>
            <p className="app-eyebrow">
              {game ? `${game.name.toUpperCase()} · ` : ""}ROOM {gate.code}
            </p>
            <h1 className="app-page-title">{state.title}</h1>
          </div>
        </div>

        <p className="app-lede">{state.copy}</p>

        <div className="room-gate-stats">
          <span>
            <Users aria-hidden="true" className="size-4" />
            {gate.playerCount} of {gate.maxPlayers} seats
          </span>
          <span>
            <Lock aria-hidden="true" className="size-4" />
            Hosted by {gate.hostNickname}
          </span>
          <span>Needs {gate.minPlayers}+ players</span>
        </div>

        {error && (
          <FormNotice tone={error.tone} title={error.title}>
            <p>{error.message}</p>
          </FormNotice>
        )}

        <div className="app-page-actions">
          {state.canJoin ? (
            <button
              type="button"
              className="app-btn app-btn-primary app-btn-lg"
              onClick={() => void join()}
              disabled={pending}
            >
              {pending ? (
                <>
                  <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                  Joining room…
                </>
              ) : (
                <>
                  Join this room
                  <ArrowRight aria-hidden="true" className="size-4" />
                </>
              )}
            </button>
          ) : (
            <Link href="/create-room" className="app-btn app-btn-primary app-btn-lg">
              Start a new room
            </Link>
          )}

          <Link href={`/join?code=${gate.code}`} className="app-btn app-btn-ghost app-btn-lg">
            Change guest profile
          </Link>
          <Link href="/games" className="app-btn app-btn-ghost app-btn-lg">
            Browse games
          </Link>
        </div>
      </div>
    </div>
  );
}
