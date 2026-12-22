"use client";

import { ArrowUpRight, Crown, RefreshCw, Trophy } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { FormNotice } from "@/components/app/FormNotice";
import { useGuest } from "@/components/app/GuestProvider";
import { Avatar } from "@/components/ui/Avatar";
import { avatarIndex } from "@/config/avatars";
import { getGame } from "@/games/registry";
import type { Leaderboard, LeaderboardRow } from "@/lib/crews/types";
import { cn } from "@/lib/utils";

type Notice = { tone: "warn" | "error"; title: string; message: string } | null;

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function rowMeta(row: LeaderboardRow) {
  const parts = [`${row.matches} ${row.matches === 1 ? "match" : "matches"}`, `${row.wins} ${row.wins === 1 ? "win" : "wins"}`];
  if (row.avgResponseMs !== null) parts.push(`${Math.round(row.avgResponseMs / 100) / 10}s avg`);
  return parts.join(" · ");
}

export function LeaderboardPanel({ crewCode }: { crewCode: string | null }) {
  const { guest, loading: guestLoading } = useGuest();
  const key = crewCode ?? "global";
  const [data, setData] = useState<{ key: string; board: Leaderboard } | null>(null);
  const [loadError, setLoadError] = useState<{ key: string; notice: NonNullable<Notice> } | null>(
    null,
  );
  const [reloadToken, setReloadToken] = useState(0);

  const guestId = guest?.id ?? null;

  useEffect(() => {
    if (guestLoading && !crewCode) return;

    let active = true;
    const url = crewCode ? `/api/leaderboard?crew=${crewCode}` : "/api/leaderboard";

    fetch(url, { cache: "no-store" })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as
          | (Leaderboard & { error?: string })
          | null;
        if (!active) return;

        if (!response.ok || !payload?.rows) {
          setLoadError({
            key,
            notice:
              response.status === 404
                ? {
                    tone: "warn",
                    title: "CREW NOT FOUND",
                    message: payload?.error ?? "That crew doesn't exist.",
                  }
                : response.status === 422
                  ? {
                      tone: "warn",
                      title: "BAD CREW CODE",
                      message: payload?.error ?? "Crew codes are 6 letters or numbers.",
                    }
                  : response.status === 503
                    ? {
                        tone: "warn",
                        title: "THE BOARD ISN'T LIVE YET",
                        message: payload?.error ?? "The server isn't connected.",
                      }
                    : {
                        tone: "error",
                        title: "COULDN'T LOAD THE BOARD",
                        message: payload?.error ?? "Something went wrong. Try again.",
                      },
          });
          return;
        }

        setLoadError(null);
        setData({ key, board: payload });
      })
      .catch(() => {
        if (active) {
          setLoadError({
            key,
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
  }, [crewCode, guestId, guestLoading, key, reloadToken]);

  const current = data && data.key === key ? data.board : null;
  const currentError = loadError && loadError.key === key ? loadError.notice : null;

  return (
    <div className="board">
      <div className="board-tabs" role="navigation" aria-label="Leaderboard scope">
        <Link
          href="/leaderboard"
          className={cn("board-tab", !crewCode && "is-active")}
          aria-current={!crewCode ? "page" : undefined}
        >
          Global board
        </Link>
        <Link
          href={crewCode ? `/leaderboard?crew=${crewCode}` : "/crews"}
          className={cn("board-tab", Boolean(crewCode) && "is-active")}
          aria-current={crewCode ? "page" : undefined}
        >
          {crewCode ? `Crew ${crewCode}` : "Crew boards"}
        </Link>
      </div>

      {currentError ? (
        <>
          <FormNotice tone={currentError.tone} title={currentError.title}>
            <p>{currentError.message}</p>
          </FormNotice>
          <div className="app-page-actions">
            <button
              type="button"
              className="app-btn app-btn-ghost"
              onClick={() => setReloadToken((token) => token + 1)}
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              Try again
            </button>
            <Link href="/leaderboard" className="app-btn app-btn-primary">
              Global board
            </Link>
          </div>
        </>
      ) : !current ? (
        <div aria-busy="true">
          <p className="sr-only">Loading the leaderboard</p>
          <div className="board-skeleton" aria-hidden="true">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="board-skeleton-row" />
            ))}
          </div>
        </div>
      ) : (
        <>
          {current.crew && (
            <section className="board-crew-card" aria-label="Crew board">
              <div className="board-crew-identity">
                <Avatar
                  name={current.crew.name}
                  index={avatarIndex(current.crew.emblem)}
                  size="md"
                />
                <div>
                  <p className="app-eyebrow">CREW BOARD · {current.crew.code}</p>
                  <p className="board-crew-name">{current.crew.name}</p>
                </div>
              </div>
              <Link
                href={`/crews/${current.crew.code}`}
                className="app-btn app-btn-ghost app-btn-sm"
              >
                Open crew
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </section>
          )}

          {current.rows.length === 0 ? (
            <div className="board-empty">
              <Trophy aria-hidden="true" className="size-5" />
              <p>
                {current.crew
                  ? "No finished crew-tagged matches yet. Tag this crew when hosting and the first result lands here."
                  : "No finished matches yet. Play a room to put the first name on the board."}
              </p>
              <Link href={current.crew ? `/create-room?crew=${current.crew.code}` : "/create-room"} className="app-btn app-btn-primary app-btn-sm">
                Host a room
              </Link>
            </div>
          ) : (
            <ol className="board-list">
              {current.rows.map((row, index) => {
                const isYou = row.guestId === guestId;
                const game = row.favouriteGame ? getGame(row.favouriteGame) : undefined;
                return (
                  <li
                    key={row.guestId}
                    className={cn("board-row", index < 3 && "is-podium", isYou && "is-you")}
                    data-you={isYou ? "true" : undefined}
                  >
                    <span className="board-place">
                      {index === 0 ? <Crown aria-hidden="true" className="size-4" /> : index + 1}
                    </span>
                    <Avatar name={row.nickname} index={avatarIndex(row.avatar)} size="md" />
                    <div className="board-body">
                      <p className="board-name">
                        <span className="board-name-text">{row.nickname}</span>
                        {isYou && <span className="board-you-chip">YOU</span>}
                      </p>
                      <p className="board-meta">
                        {rowMeta(row)}
                        {game ? ` · ${game.name}` : ""}
                      </p>
                      <p className="board-meta board-meta-dim">Last played {formatDate(row.lastPlayedAt)}</p>
                    </div>
                    <p className="board-points">
                      {row.points.toLocaleString("en-US")}
                      <span>pts</span>
                    </p>
                  </li>
                );
              })}
            </ol>
          )}
        </>
      )}
    </div>
  );
}
