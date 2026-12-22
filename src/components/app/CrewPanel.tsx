"use client";

import {
  ArrowLeft,
  ArrowUpRight,
  LogOut,
  LoaderCircle,
  ShieldOff,
  Trophy,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Reveal } from "@/components/animations/Reveal";
import { FormNotice } from "@/components/app/FormNotice";
import { useGuest } from "@/components/app/GuestProvider";
import { Avatar } from "@/components/ui/Avatar";
import { avatarIndex } from "@/config/avatars";
import { getGame } from "@/games/registry";
import type { CrewDetail } from "@/lib/crews/types";
import { cn } from "@/lib/utils";

type Notice = { tone: "warn" | "error"; title: string; message: string } | null;
type Action = "join" | "leave" | "disband";

const ACTION_TITLE: Record<Action, string> = {
  join: "COULDN'T JOIN THE CREW",
  leave: "COULDN'T LEAVE THE CREW",
  disband: "COULDN'T DISBAND THE CREW",
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function CrewPanel({ code }: { code: string }) {
  const router = useRouter();
  const { guest, loading: guestLoading } = useGuest();
  const [data, setData] = useState<{ code: string; detail: CrewDetail } | null>(null);
  const [loadError, setLoadError] = useState<{
    code: string;
    notice: NonNullable<Notice>;
  } | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState<Action | null>(null);
  const [confirming, setConfirming] = useState<"leave" | "disband" | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const guestId = guest?.id ?? null;

  useEffect(() => {
    if (guestLoading) return;

    let active = true;

    fetch(`/api/crews/${code}`, { cache: "no-store" })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as
          | (CrewDetail & { error?: string })
          | null;
        if (!active) return;

        if (!response.ok || !payload?.crew) {
          setLoadError({
            code,
            notice:
              response.status === 404
                ? {
                    tone: "warn",
                    title: "CREW NOT FOUND",
                    message: payload?.error ?? "That crew doesn't exist.",
                  }
                : response.status === 503
                  ? {
                      tone: "warn",
                      title: "CREWS AREN'T LIVE YET",
                      message: payload?.error ?? "The crew server isn't connected.",
                    }
                  : {
                      tone: "error",
                      title: "COULDN'T LOAD THIS CREW",
                      message: payload?.error ?? "Something went wrong. Try again.",
                    },
          });
          return;
        }

        setLoadError(null);
        setData({ code, detail: payload });
      })
      .catch(() => {
        if (active) {
          setLoadError({
            code,
            notice: {
              tone: "error",
              title: "NETWORK ERROR",
              message: "Check your connection and try again.",
            },
          });
        }
      });

    return () => {
      active = false;
    };
  }, [code, guestId, guestLoading, reloadToken]);

  async function act(action: Action) {
    setBusy(action);
    setConfirming(null);
    setNotice(null);

    try {
      const response = await fetch(
        action === "join" ? "/api/crews/join" : `/api/crews/${code}/${action}`,
        {
          method: "POST",
          ...(action === "join"
            ? {
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code }),
              }
            : {}),
        },
      );
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        if (response.status === 401) {
          setNotice({
            tone: "warn",
            title: "NICKNAME NEEDED",
            message: "Set a nickname before joining a crew.",
          });
        } else if (response.status === 503) {
          setNotice({
            tone: "warn",
            title: "CREWS AREN'T LIVE YET",
            message: payload?.error ?? "The crew server isn't connected.",
          });
        } else if (response.status === 429) {
          setNotice({
            tone: "warn",
            title: "TOO MANY ATTEMPTS",
            message: payload?.error ?? "Give it a minute and try again.",
          });
        } else {
          setNotice({
            tone: "error",
            title: ACTION_TITLE[action],
            message: payload?.error ?? "Something went wrong. Try again.",
          });
        }
        setBusy(null);
        return;
      }

      if (action === "disband") {
        router.push("/crews");
        router.refresh();
        return;
      }

      setBusy(null);
      setReloadToken((token) => token + 1);
    } catch {
      setNotice({
        tone: "error",
        title: "NETWORK ERROR",
        message: "Check your connection and try again.",
      });
      setBusy(null);
    }
  }

  const current = data && data.code === code ? data : null;
  const currentError = loadError && loadError.code === code ? loadError.notice : null;

  if (guestLoading || (!current && !currentError)) {
    return (
      <div className="crew-detail" aria-busy="true">
        <p className="sr-only">Loading this crew</p>
        <div className="crew-panel crew-skeleton crew-skeleton--hero" aria-hidden="true" />
        <div className="crew-grid">
          <div className="crew-main">
            <div className="crew-panel crew-skeleton" aria-hidden="true" />
          </div>
          <div className="crew-side">
            <div className="crew-panel crew-skeleton" aria-hidden="true" />
          </div>
        </div>
      </div>
    );
  }

  if (currentError || !current) {
    const failure = currentError ?? {
      tone: "error" as const,
      title: "COULDN'T LOAD THIS CREW",
      message: "Something went wrong. Try again.",
    };
    return (
      <div className="crew-grid">
        <div className="crew-main">
          <FormNotice tone={failure.tone} title={failure.title}>
            <p>{failure.message}</p>
          </FormNotice>
          <div className="app-page-actions">
            <button
              type="button"
              className="app-btn app-btn-ghost"
              onClick={() => setReloadToken((token) => token + 1)}
            >
              Try again
            </button>
            <Link href="/crews" className="app-btn app-btn-primary">
              Back to your crews
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { crew, members, totals, matches, isMember, isOwner } = current.detail;
  const roleLabel = isOwner ? "OWNER" : isMember ? "MEMBER" : "VISITOR";

  return (
    <div className="crew-detail">
      <section className="crew-panel crew-hero-panel" aria-labelledby="crew-title">
        <div className="crew-hero">
          <Avatar name={crew.name} index={avatarIndex(crew.emblem)} size="lg" />
          <div className="crew-hero-body">
            <p className="app-eyebrow">CREW · {crew.code}</p>
            <h2 id="crew-title" className="crew-hero-name">
              {crew.name}
            </h2>
            <p className="crew-meta">
              Started {formatDate(crew.createdAt)} · {totals.members}{" "}
              {totals.members === 1 ? "member" : "members"}
            </p>
          </div>
          <span className="app-chip crew-status-chip">{roleLabel}</span>
        </div>

        <dl className="crew-stat-grid">
          <div className="crew-stat">
            <dt>Members</dt>
            <dd>{totals.members}</dd>
          </div>
          <div className="crew-stat">
            <dt>Points</dt>
            <dd>{totals.points.toLocaleString("en-US")}</dd>
          </div>
          <div className="crew-stat">
            <dt>Match wins</dt>
            <dd>{totals.wins}</dd>
          </div>
          <div className="crew-stat">
            <dt>Matches played</dt>
            <dd>{totals.matches}</dd>
          </div>
        </dl>
      </section>

      <div className="crew-grid">
        <div className="crew-main">
          <Reveal>
            <section className="crew-panel" aria-labelledby="crew-members">
              <div className="crew-panel-head">
                <div>
                  <p className="app-eyebrow">MEMBERS</p>
                  <h2 id="crew-members" className="crew-panel-title">
                    The roster.
                  </h2>
                </div>
                <span className="app-chip">
                  <Trophy aria-hidden="true" className="size-3.5" />
                  {totals.wins} {totals.wins === 1 ? "WIN" : "WINS"}
                </span>
              </div>

              <ul className="crew-members">
                {members.map((member) => (
                  <li
                    key={member.guestId}
                    className={cn("crew-member", member.guestId === guestId && "is-you")}
                  >
                    <span className="crew-member-avatar">
                      <Avatar name={member.nickname} index={avatarIndex(member.avatar)} size="md" />
                      <span
                        className={cn("crew-presence", member.online && "is-online")}
                        title={member.online ? "Online" : "Away"}
                      />
                    </span>
                    <div className="crew-member-body">
                      <p className="crew-member-name">
                        <span className="crew-member-name-text">{member.nickname}</span>
                        {member.role === "owner" && <span className="crew-badge">OWNER</span>}
                        {member.guestId === guestId && <span className="crew-badge">YOU</span>}
                      </p>
                      <p className="crew-member-meta">
                        {member.matches} {member.matches === 1 ? "match" : "matches"} ·{" "}
                        {member.wins} {member.wins === 1 ? "win" : "wins"} · {member.roundWins} round
                        {member.roundWins === 1 ? "" : "s"} won
                      </p>
                    </div>
                    <p className="crew-member-points">
                      {member.points.toLocaleString("en-US")}
                      <span>pts</span>
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          </Reveal>

          <Reveal delay={0.05}>
            <section className="crew-panel" aria-labelledby="crew-matches">
              <div className="crew-panel-head">
                <div>
                  <p className="app-eyebrow">RECENT MATCHES</p>
                  <h2 id="crew-matches" className="crew-panel-title">
                    Tagged and finished.
                  </h2>
                </div>
              </div>

              {matches.length === 0 ? (
                <p className="crew-empty">
                  No finished crew-tagged matches yet. Host a room with this crew selected and its
                  result lands here.
                </p>
              ) : (
                <ul className="crew-matches">
                  {matches.map((match) => (
                    <li key={match.code} className="crew-match">
                      <div className="crew-match-body">
                        <p className="crew-match-name">
                          <Link href={`/room/${match.code}`}>
                            {getGame(match.gameSlug)?.name ?? match.gameSlug}
                          </Link>
                          <span className="crew-match-code">{match.code}</span>
                        </p>
                        <p className="crew-match-meta">
                          {formatDate(match.finishedAt)} · {match.playerCount}{" "}
                          {match.playerCount === 1 ? "player" : "players"}
                          {match.winnerNickname ? ` · won by ${match.winnerNickname}` : ""}
                        </p>
                      </div>
                      <Link href={`/room/${match.code}`} className="app-btn app-btn-ghost app-btn-sm">
                        Open
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </Reveal>
        </div>

        <div className="crew-side">
          <Reveal delay={0.05}>
            <section className="crew-panel" aria-labelledby="crew-spot">
              <div className="crew-panel-head">
                <div>
                  <p className="app-eyebrow">YOUR SPOT</p>
                  <h2 id="crew-spot" className="crew-panel-title">
                    {!guestId
                      ? "Pick a nickname to join."
                      : isOwner
                        ? "You run this crew."
                        : isMember
                          ? "You're on the roster."
                          : "Not on the roster yet."}
                  </h2>
                </div>
              </div>

              {notice && (
                <FormNotice tone={notice.tone} title={notice.title}>
                  <p>{notice.message}</p>
                </FormNotice>
              )}

              {!guestId ? (
                <>
                  <p className="crew-copy">
                    Crews hang off your guest. Set a nickname first, then come back to this code.
                  </p>
                  <div className="app-page-actions">
                    <Link href="/join" className="app-btn app-btn-primary">
                      Set a nickname
                      <ArrowUpRight aria-hidden="true" className="size-4" />
                    </Link>
                  </div>
                </>
              ) : isMember ? (
                <>
                  <p className="crew-copy">
                    {isOwner
                      ? "Share the code so the group can join. You can disband the crew when the run is over."
                      : "You can leave at any time. Your match history stays with your guest."}
                  </p>

                  {isOwner ? (
                    confirming === "disband" ? (
                      <div className="crew-confirm crew-confirm--danger">
                        <p>Disband {crew.name} for everyone? The roster and tag go; finished matches stay.</p>
                        <div className="crew-confirm-actions">
                          <button
                            type="button"
                            className="app-btn app-btn-primary app-btn-sm"
                            onClick={() => void act("disband")}
                            disabled={busy === "disband"}
                          >
                            {busy === "disband" ? (
                              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                            ) : (
                              <ShieldOff aria-hidden="true" className="size-4" />
                            )}
                            Yes, disband
                          </button>
                          <button
                            type="button"
                            className="app-btn app-btn-sm app-btn-ghost"
                            onClick={() => setConfirming(null)}
                          >
                            Keep it
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="app-btn app-btn-ghost crew-control-btn"
                        onClick={() => setConfirming("disband")}
                      >
                        <ShieldOff aria-hidden="true" className="size-4" />
                        Disband crew
                      </button>
                    )
                  ) : confirming === "leave" ? (
                    <div className="crew-confirm">
                      <p>Leave {crew.name}? You can rejoin with its code later.</p>
                      <div className="crew-confirm-actions">
                        <button
                          type="button"
                          className="app-btn app-btn-ghost app-btn-sm"
                          onClick={() => void act("leave")}
                          disabled={busy === "leave"}
                        >
                          {busy === "leave" ? (
                            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                          ) : (
                            <LogOut aria-hidden="true" className="size-4" />
                          )}
                          Yes, leave
                        </button>
                        <button
                          type="button"
                          className="app-btn app-btn-sm app-btn-ghost"
                          onClick={() => setConfirming(null)}
                        >
                          Stay
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="app-btn app-btn-ghost crew-control-btn"
                      onClick={() => setConfirming("leave")}
                    >
                      <LogOut aria-hidden="true" className="size-4" />
                      Leave crew
                    </button>
                  )}
                </>
              ) : (
                <>
                  <p className="crew-copy">
                    Join with the crew&rsquo;s code and every match you finish counts toward its
                    board.
                  </p>
                  <button
                    type="button"
                    className="app-btn app-btn-primary crew-control-btn"
                    onClick={() => void act("join")}
                    disabled={busy === "join"}
                  >
                    {busy === "join" ? (
                      <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                    ) : (
                      <UserPlus aria-hidden="true" className="size-4" />
                    )}
                    {busy === "join" ? "Joining…" : "Join crew"}
                  </button>
                </>
              )}
            </section>
          </Reveal>

          <Reveal delay={0.1}>
            <section className="crew-panel crew-board-panel" aria-labelledby="crew-board">
              <p className="app-eyebrow">CREW BOARD</p>
              <h2 id="crew-board" className="crew-panel-title">
                Where the crew stands.
              </h2>
              <p className="crew-copy">
                Tag a room with this crew when you host. Every finished match counts toward this
                crew&rsquo;s board.
              </p>
              <div className="app-page-actions">
                <Link href={`/leaderboard?crew=${crew.code}`} className="app-btn app-btn-primary">
                  Open the crew board
                </Link>
                {isMember && (
                  <Link href={`/create-room?crew=${crew.code}`} className="app-btn app-btn-ghost">
                    Host a crew room
                  </Link>
                )}
              </div>
            </section>
          </Reveal>
        </div>
      </div>

      <Link href="/crews" className="app-back crew-back">
        <ArrowLeft aria-hidden="true" className="size-4" />
        All crews
      </Link>
    </div>
  );
}
