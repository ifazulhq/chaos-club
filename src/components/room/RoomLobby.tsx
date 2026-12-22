"use client";

import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Link2,
  LoaderCircle,
  LogOut,
  Play,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { FormNotice } from "@/components/app/FormNotice";
import { GameIcon } from "@/components/app/GameIcon";
import { Avatar } from "@/components/ui/Avatar";
import { avatarIndex } from "@/config/avatars";
import { GAMES, getGame } from "@/games/registry";
import { supabaseBrowser } from "@/lib/supabase/browser";
import type { RoomSnapshot, RoomStatus } from "@/lib/rooms/types";
import { cn } from "@/lib/utils";

type Connection = "connecting" | "live" | "polling" | "offline";
type Confirmation = "leave" | "cancel" | null;

const CONNECTION_LABEL: Record<Connection, string> = {
  connecting: "Connecting",
  live: "Live updates",
  polling: "Auto-refresh",
  offline: "Polling fallback",
};

function statusMeta(status: RoomStatus, round: number, total: number) {
  switch (status) {
    case "WAITING":
      return {
        label: "Waiting for players",
        hint: "Seats stay open until the host starts the match.",
        countdownLabel: "Room closes in",
      };
    case "STARTING":
      return {
        label: "Starting",
        hint: "The server is dealing the first round.",
        countdownLabel: "Round starts in",
      };
    case "IN_PROGRESS":
      return {
        label: `Round ${Math.max(round, 1)} of ${total}`,
        hint: "The room is mid-match. Scores update server-side.",
        countdownLabel: "Next phase in",
      };
    case "ROUND_SUBMISSION":
      return {
        label: `Round ${round} · Answers open`,
        hint: "Players are locking in their answers.",
        countdownLabel: "Answers close in",
      };
    case "ROUND_REVEAL":
      return {
        label: `Round ${round} · Reveal`,
        hint: "The room is seeing what everyone said.",
        countdownLabel: "Next up in",
      };
    case "ROUND_SCORING":
      return {
        label: `Round ${round} · Scoring`,
        hint: "The server is counting points.",
        countdownLabel: "Next up in",
      };
    case "FINISHED":
      return {
        label: "Match finished",
        hint: "Final scores are locked in.",
        countdownLabel: null,
      };
    case "CANCELLED":
      return {
        label: "Room closed",
        hint: "This room is no longer active.",
        countdownLabel: null,
      };
  }
}

function formatClock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function sortStandings(players: RoomSnapshot["players"]) {
  return [...players].sort(
    (a, b) => b.score - a.score || b.roundWins - a.roundWins,
  );
}

async function writeClipboard(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    // Fall through to the execCommand path when the Clipboard API is blocked.
  }

  try {
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const copiedOk = document.execCommand("copy");
    area.remove();
    return copiedOk;
  } catch {
    return false;
  }
}

export function RoomLobby({ initialSnapshot }: { initialSnapshot: RoomSnapshot }) {
  const router = useRouter();
  const game = getGame(initialSnapshot.room.gameSlug) ?? GAMES[0];

  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [clockOffset, setClockOffset] = useState(
    () => Date.parse(initialSnapshot.room.serverTime) - Date.now(),
  );
  const [now, setNow] = useState<number | null>(null);
  const [connection, setConnection] = useState<Connection>("connecting");
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation>(null);
  const [pending, setPending] = useState<Confirmation>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fatal, setFatal] = useState<string | null>(null);

  const inFlight = useRef(false);
  const mounted = useRef(true);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const current = snapshot.room;
  const you = snapshot.you;
  const players = snapshot.players;
  const meta = statusMeta(current.status, current.currentRound, current.totalRounds);
  const terminal = current.status === "FINISHED" || current.status === "CANCELLED";
  const active = !fatal && !terminal;
  const started = current.status !== "WAITING";
  const roster = current.status === "FINISHED" ? sortStandings(players) : players;
  const seatsLeft = Math.max(0, current.maxPlayers - players.length);
  const needed = Math.max(0, current.minPlayers - players.length);
  const playable = !terminal && current.status !== "WAITING";

  useEffect(() => {
    if (!fatal && playable) router.push(`/room/${current.code}/play`);
  }, [fatal, playable, current.code, router]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, []);

  useEffect(() => {
    const prime = setTimeout(() => setNow(Date.now()), 0);
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearTimeout(prime);
      clearInterval(timer);
    };
  }, []);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;

    try {
      const response = await fetch(`/api/rooms/${initialSnapshot.room.code}`, {
        cache: "no-store",
      });
      if (!mounted.current) return;

      if (response.ok) {
        const next = (await response.json()) as RoomSnapshot;
        setSnapshot(next);
        setClockOffset(Date.parse(next.room.serverTime) - Date.now());
        return;
      }

      if (response.status === 403) {
        setFatal("You're not in this room anymore.");
        return;
      }

      if (response.status === 404) {
        setFatal("This room no longer exists.");
        return;
      }

      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? "Couldn't refresh the room.");
    } catch {
      if (mounted.current) setConnection("offline");
    } finally {
      inFlight.current = false;
    }
  }, [initialSnapshot.room.code]);

  const tick = useCallback(async () => {
    try {
      const response = await fetch(`/api/rooms/${initialSnapshot.room.code}/tick`, {
        method: "POST",
      });
      if (!response.ok) return;
      const data = (await response.json()) as { changed?: boolean };
      if (data.changed) await refresh();
    } catch {
      // Realtime and the slower snapshot poll recover from a missed tick.
    }
  }, [initialSnapshot.room.code, refresh]);

  const heartbeat = useCallback(async () => {
    try {
      await fetch(`/api/rooms/${initialSnapshot.room.code}/heartbeat`, { method: "POST" });
    } catch {
      // Presence catches up on the next heartbeat.
    }
  }, [initialSnapshot.room.code]);

  useEffect(() => {
    if (!active) return;

    const primer = setTimeout(() => {
      void heartbeat().then(() => refresh());
    }, 0);
    const snapshotTimer = setInterval(() => void refresh(), 5000);
    const tickTimer = setInterval(() => void tick(), 2000);
    const heartbeatTimer = setInterval(() => void heartbeat(), 15000);

    return () => {
      clearTimeout(primer);
      clearInterval(snapshotTimer);
      clearInterval(tickTimer);
      clearInterval(heartbeatTimer);
    };
  }, [active, refresh, tick, heartbeat]);

  useEffect(() => {
    if (!active) return;

    const client = supabaseBrowser();
    if (!client) {
      const fallback = setTimeout(() => setConnection("polling"), 0);
      return () => clearTimeout(fallback);
    }

    const channel = client
      .channel(`room:${initialSnapshot.room.code}`, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "room:update" }, () => {
        void refresh();
      })
      .subscribe((state) => {
        if (state === "SUBSCRIBED") {
          setConnection("live");
          void refresh();
        } else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT" || state === "CLOSED") {
          setConnection("offline");
        }
      });

    return () => {
      void client.removeChannel(channel);
    };
  }, [active, refresh, initialSnapshot.room.code]);

  useEffect(() => {
    if (!active) return;

    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const onOnline = () => void refresh();

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
    };
  }, [active, refresh]);

  async function copyValue(value: string, kind: "code" | "link") {
    setError(null);
    const copiedOk = await writeClipboard(value);
    if (!copiedOk) {
      setError("Copy failed. Select the room code and copy it manually.");
      return;
    }
    setCopied(kind);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(null), 2400);
  }

  async function startMatch() {
    setStarting(true);
    setError(null);
    try {
      const response = await fetch(`/api/rooms/${current.code}/start`, { method: "POST" });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? "Couldn't start the match.");
        setStarting(false);
        return;
      }
      await refresh();
      setStarting(false);
    } catch {
      setError("Network error. Try again.");
      setStarting(false);
    }
  }

  async function leaveRoom() {
    setPending("leave");
    setError(null);
    try {
      const response = await fetch(`/api/rooms/${current.code}/leave`, { method: "POST" });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? "Couldn't leave the room.");
        setPending(null);
        return;
      }
      router.push("/games");
      router.refresh();
    } catch {
      setError("Network error. Try again.");
      setPending(null);
    }
  }

  async function cancelRoom() {
    setPending("cancel");
    setError(null);
    try {
      const response = await fetch(`/api/rooms/${current.code}/cancel`, { method: "POST" });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? "Couldn't cancel the room.");
        setPending(null);
        return;
      }
      router.push("/games");
      router.refresh();
    } catch {
      setError("Network error. Try again.");
      setPending(null);
    }
  }

  const target = current.status === "WAITING" ? current.idleExpiresAt : current.deadlineAt;
  const remainingMs =
    now !== null && target && meta.countdownLabel ? Date.parse(target) - (now + clockOffset) : null;
  const countdown = remainingMs !== null && Number.isFinite(remainingMs) ? formatClock(remainingMs) : null;

  if (fatal) {
    return (
      <div className="app-page room-page">
        <div className="room-closed">
          <p className="app-eyebrow">ROOM UNAVAILABLE</p>
          <h1 className="app-page-title">That room isn&rsquo;t yours anymore.</h1>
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

  return (
    <div className="app-page room-page">
      <div className="room-top">
        <Link href="/games" className="app-back">
          <ArrowLeft aria-hidden="true" className="size-4" />
          All games
        </Link>
        <span
          className={cn("room-conn", connection === "live" && "is-live", connection === "offline" && "is-offline")}
          aria-live="polite"
        >
          <span className="live-dot" aria-hidden="true" />
          {CONNECTION_LABEL[connection]}
        </span>
      </div>

      <header className="room-hero">
        <div className="room-hero-main">
          <div className="room-hero-head">
            <GameIcon art={game.art} tone={game.tone} />
            <div>
              <p className="app-eyebrow">
                {game.name.toUpperCase()} · {meta.label.toUpperCase()}
              </p>
              <h1 className="room-code">{current.code}</h1>
              {current.crew && (
                <Link
                  href={`/crews/${current.crew.code}`}
                  className="room-crew-chip"
                  aria-label={`Crew ${current.crew.name}`}
                >
                  <Avatar
                    name={current.crew.name}
                    index={avatarIndex(current.crew.emblem)}
                    size="sm"
                  />
                  <span className="room-crew-chip-body">
                    <span className="room-crew-chip-label">CREW</span>
                    <span className="room-crew-chip-name">{current.crew.name}</span>
                  </span>
                </Link>
              )}
            </div>
          </div>
          <p className="app-lede">{meta.hint}</p>
        </div>

        <div className="room-hero-actions">
          <button
            type="button"
            className="app-btn app-btn-primary app-btn-lg"
            onClick={() => void copyValue(current.code, "code")}
          >
            {copied === "code" ? (
              <Check aria-hidden="true" className="size-4" />
            ) : (
              <Copy aria-hidden="true" className="size-4" />
            )}
            {copied === "code" ? "Code copied" : "Copy code"}
          </button>
          <button
            type="button"
            className="app-btn app-btn-ghost app-btn-lg"
            onClick={() => void copyValue(`${window.location.origin}/room/${current.code}`, "link")}
          >
            {copied === "link" ? (
              <Check aria-hidden="true" className="size-4" />
            ) : (
              <Link2 aria-hidden="true" className="size-4" />
            )}
            {copied === "link" ? "Link copied" : "Copy invite link"}
          </button>
        </div>
      </header>

      {error && (
        <div className="room-alert">
          <FormNotice tone="error" title="SOMETHING DIDN'T LAND">
            <p>{error}</p>
          </FormNotice>
        </div>
      )}

      {current.status === "CANCELLED" && (
        <div className="room-alert">
          <FormNotice tone="warn" title="THIS ROOM IS CLOSED">
            <p>The host ended the match. Nothing else happens here.</p>
            <Link href="/create-room" className="room-notice-link">
              Start a new room
            </Link>
          </FormNotice>
        </div>
      )}

      <div className="room-grid">
        <div className="room-main">
          <section className="room-panel room-roster" aria-labelledby="roster-title">
          <div className="room-panel-head">
            <div>
              <p className="app-eyebrow">THE ROSTER</p>
              <h2 id="roster-title" className="room-panel-title">
                {players.length} {players.length === 1 ? "player" : "players"} in
              </h2>
            </div>
            <span className="app-chip">
              {current.status === "WAITING"
                ? needed > 0
                  ? `${needed} more to start`
                  : "Min players met"
                : `${current.minPlayers}–${current.maxPlayers} players`}
            </span>
          </div>

          <ul className="room-players">
            {roster.map((player) => (
              <li
                key={player.guestId}
                className={cn("room-player", player.guestId === you.guestId && "is-you")}
              >
                <span className="room-player-avatar">
                  <Avatar
                    name={player.nickname}
                    index={avatarIndex(player.avatar)}
                    size="md"
                  />
                  <span
                    className={cn("room-presence", player.online && "is-online")}
                    title={player.online ? "Online" : "Away"}
                  />
                </span>

                <div className="room-player-body">
                  <p className="room-player-name">
                    <span className="room-player-name-text">{player.nickname}</span>
                    {player.isHost && (
                      <span className="room-tag room-tag--host">
                        <Crown aria-hidden="true" className="size-3" />
                        Host
                      </span>
                    )}
                    {player.guestId === you.guestId && <span className="room-tag">You</span>}
                  </p>
                  <p className="room-player-meta">
                    {player.online ? "Online" : "Away"}
                    {started && (
                      <>
                        {" · "}
                        {player.roundWins} {player.roundWins === 1 ? "round win" : "round wins"}
                      </>
                    )}
                  </p>
                </div>

                {started ? (
                  <p className="room-player-score">
                    {player.score}
                    <span>pts</span>
                  </p>
                ) : (
                  <span className="room-player-state">{player.isHost ? "Hosting" : "In"}</span>
                )}
              </li>
            ))}

            {seatsLeft > 0 &&
              Array.from({ length: seatsLeft }, (_, index) => (
                <li key={`seat-${index}`} className="room-player room-player--empty">
                  <span className="room-seat-avatar" aria-hidden="true">
                    +
                  </span>
                  <div className="room-player-body">
                    <p className="room-player-name room-player-name--muted">Open seat</p>
                    <p className="room-player-meta">Waiting on the group chat</p>
                  </div>
                </li>
              ))}
          </ul>

          {needed > 0 && current.status === "WAITING" && (
            <p className="room-roster-note">
              <Users aria-hidden="true" className="size-4" />
              {game.shortName} needs at least {current.minPlayers} players. {needed} more to go.
            </p>
          )}
          </section>

          <section className="room-panel room-brief" aria-labelledby="brief-title">
            <div className="room-panel-head">
              <div>
                <p className="app-eyebrow">HOW IT PLAYS</p>
                <h2 id="brief-title" className="room-panel-title">
                  {game.name}
                </h2>
              </div>
              <span className="app-chip">{current.minPlayers}+ players</span>
            </div>
            <ol className="room-brief-list">
              {game.rules.map((rule, index) => (
                <li key={rule}>
                  <span className="room-brief-step">{String(index + 1).padStart(2, "0")}</span>
                  <p>{rule}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="room-side">
          <section className="room-panel room-status" aria-label="Room status">
            <div className="room-status-head">
              <p className="app-eyebrow">ROOM STATUS</p>
              <span
                className={cn(
                  "room-pill",
                  current.status === "WAITING" && "is-idle",
                  current.status === "FINISHED" && "is-done",
                  current.status === "CANCELLED" && "is-dead",
                )}
              >
                {meta.label}
              </span>
            </div>

            {countdown && meta.countdownLabel && (
              <div className="room-clock">
                <p>{meta.countdownLabel}</p>
                <p className="room-clock-value">{countdown}</p>
              </div>
            )}

            <p className="app-hint room-status-hint">{meta.hint}</p>

            <dl className="room-facts">
              <div>
                <dt>Game</dt>
                <dd>{game.shortName}</dd>
              </div>
              <div>
                <dt>Rounds</dt>
                <dd>{current.totalRounds}</dd>
              </div>
              <div>
                <dt>Answer window</dt>
                <dd>{snapshot.rules.submissionSeconds}s</dd>
              </div>
              <div>
                <dt>Reveal</dt>
                <dd>{snapshot.rules.revealSeconds}s</dd>
              </div>
              {current.crew && (
                <div>
                  <dt>Crew</dt>
                  <dd>{current.crew.name}</dd>
                </div>
              )}
            </dl>

            <p className="app-build-note">
              <span className="live-dot" aria-hidden="true" />
              Round play is live — answers, reveals and scores are all server-controlled.
            </p>
          </section>

          {!terminal && (
            <section className="room-panel room-controls" aria-label="Room controls">
              <p className="app-eyebrow">YOUR CONTROLS</p>

              {current.status === "WAITING" && (
                <>
                  <p className="room-control-note">
                    {you.isHost
                      ? needed > 0
                        ? `You're hosting. ${needed} more ${needed === 1 ? "player" : "players"} needed before the match can start.`
                        : "You're hosting. Everyone's in — start when the group is ready."
                      : "Waiting for the host to start the match."}
                  </p>
                  {you.isHost && (
                    <button
                      type="button"
                      className="app-btn app-btn-primary room-control-btn"
                      onClick={() => void startMatch()}
                      disabled={!snapshot.canStart || starting}
                    >
                      {starting ? (
                        <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                      ) : (
                        <Play aria-hidden="true" className="size-4" />
                      )}
                      {starting ? "Starting…" : "Start match"}
                    </button>
                  )}
                </>
              )}

              {confirmation === "leave" ? (
                <div className="room-confirm">
                  <p>
                    {current.status === "WAITING"
                      ? "Leave this lobby?"
                      : "Leave the match? Your spot won't reopen."}
                  </p>
                  <div className="room-confirm-actions">
                    <button
                      type="button"
                      className="app-btn app-btn-ghost app-btn-sm"
                      onClick={() => void leaveRoom()}
                      disabled={pending === "leave"}
                    >
                      {pending === "leave" ? (
                        <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                      ) : (
                        <LogOut aria-hidden="true" className="size-4" />
                      )}
                      Yes, leave
                    </button>
                    <button
                      type="button"
                      className="app-btn app-btn-sm room-quiet-btn"
                      onClick={() => setConfirmation(null)}
                    >
                      Stay
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="app-btn app-btn-ghost room-control-btn"
                  onClick={() => setConfirmation("leave")}
                >
                  <LogOut aria-hidden="true" className="size-4" />
                  Leave room
                </button>
              )}

              {you.isHost &&
                (confirmation === "cancel" ? (
                  <div className="room-confirm room-confirm--danger">
                    <p>Close this room for everyone? This can&rsquo;t be undone.</p>
                    <div className="room-confirm-actions">
                      <button
                        type="button"
                        className="app-btn app-btn-sm room-danger-btn"
                        onClick={() => void cancelRoom()}
                        disabled={pending === "cancel"}
                      >
                        {pending === "cancel" ? (
                          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                        ) : (
                          <X aria-hidden="true" className="size-4" />
                        )}
                        Yes, close it
                      </button>
                      <button
                        type="button"
                        className="app-btn app-btn-sm room-quiet-btn"
                        onClick={() => setConfirmation(null)}
                      >
                        Keep open
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="room-danger-link"
                    onClick={() => setConfirmation("cancel")}
                  >
                    Cancel room
                  </button>
                ))}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
