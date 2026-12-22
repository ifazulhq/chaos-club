"use client";

import {
  ArrowUpRight,
  Check,
  Copy,
  KeyRound,
  LoaderCircle,
  LogOut,
  RotateCw,
  Trophy,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Reveal } from "@/components/animations/Reveal";
import { FormNotice } from "@/components/app/FormNotice";
import { useGuest } from "@/components/app/GuestProvider";
import { Avatar } from "@/components/ui/Avatar";
import { avatarIndex } from "@/config/avatars";
import { getGame } from "@/games/registry";
import { formatRecoveryKey } from "@/lib/accounts/key";
import type { AccountState, GuestHistory } from "@/lib/accounts/types";

type Notice = { tone: "warn" | "error"; title: string; message: string } | null;
type ProfileData = { account: AccountState; history: GuestHistory };
type AccountResponse = ProfileData & { recoveryKey?: string };

function formatDate(value: string | number | null) {
  if (value === null) return "—";
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function ordinal(place: number) {
  const suffix = place === 1 ? "st" : place === 2 ? "nd" : place === 3 ? "rd" : "th";
  return `${place}${suffix}`;
}

export function ProfilePanel() {
  const { guest, loading: guestLoading, signOut } = useGuest();
  const [data, setData] = useState<(ProfileData & { guestId: string }) | null>(null);
  const [loadError, setLoadError] = useState<{
    guestId: string;
    notice: NonNullable<Notice>;
  } | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState<"claim" | "rotate" | "signout" | null>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<"rotate" | "signout" | null>(null);
  const [copied, setCopied] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const guestId = guest?.id ?? null;
  const reload = useCallback(() => setReloadToken((token) => token + 1), []);

  useEffect(() => {
    if (!guestId) return;

    let active = true;

    fetch("/api/account", { cache: "no-store" })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as
          | (AccountResponse & { error?: string })
          | null;
        if (!active) return;

        if (!response.ok || !payload?.account || !payload.history) {
          setLoadError({
            guestId,
            notice:
              response.status === 503
                ? {
                    tone: "warn",
                    title: "ACCOUNTS AREN'T LIVE YET",
                    message: payload?.error ?? "The account server isn't connected.",
                  }
                : {
                    tone: "error",
                    title: "COULDN'T LOAD YOUR PROFILE",
                    message: payload?.error ?? "Something went wrong. Try again.",
                  },
          });
          return;
        }

        setLoadError(null);
        setData({ guestId, account: payload.account, history: payload.history });
      })
      .catch(() => {
        if (active) {
          setLoadError({
            guestId,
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
  }, [guestId, reloadToken]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function requestKey(path: "/api/account" | "/api/account/rotate") {
    setBusy(path === "/api/account" ? "claim" : "rotate");
    setConfirming(null);
    setNotice(null);

    try {
      const response = await fetch(path, { method: "POST" });
      const payload = (await response.json().catch(() => null)) as
        | (AccountResponse & { error?: string })
        | null;

      if (response.ok && payload?.recoveryKey) {
        const nextAccount = payload.account;
        setPendingKey(payload.recoveryKey);
        setCopied(false);
        if (nextAccount) {
          setData((current) => (current ? { ...current, account: nextAccount } : current));
        }
        return;
      }

      setNotice({
        tone: response.status === 503 || response.status === 429 ? "warn" : "error",
        title: response.status === 409 ? "KEY ALREADY SAVED" : "COULDN'T SAVE A KEY",
        message: payload?.error ?? "Something went wrong. Try again.",
      });
      if (response.status === 409) reload();
    } catch {
      setNotice({
        tone: "error",
        title: "NETWORK ERROR",
        message: "Check your connection and try again.",
      });
    } finally {
      setBusy(null);
    }
  }

  async function copyKey() {
    if (!pendingKey) return;
    try {
      await navigator.clipboard.writeText(pendingKey);
      setCopied(true);
    } catch {
      setNotice({
        tone: "warn",
        title: "COPY BLOCKED",
        message: "This browser blocked the clipboard. Write the key down instead.",
      });
    }
  }

  async function clearBrowser() {
    setBusy("signout");
    setConfirming(null);
    await signOut();
    setData(null);
    setPendingKey(null);
    setNotice(null);
    setBusy(null);
  }

  const current = data && data.guestId === guestId ? data : null;
  const currentError = loadError && loadError.guestId === guestId ? loadError.notice : null;

  if (guestLoading || (guestId && !current && !currentError)) {
    return (
      <div className="profile-grid" aria-busy="true">
        <p className="sr-only">Loading your profile</p>
        <div className="profile-main">
          <div className="profile-panel profile-skeleton" aria-hidden="true" />
          <div className="profile-panel profile-skeleton profile-skeleton--tall" aria-hidden="true" />
        </div>
        <div className="profile-side">
          <div className="profile-panel profile-skeleton" aria-hidden="true" />
        </div>
      </div>
    );
  }

  if (!guest) {
    return (
      <div className="profile-grid">
        <div className="profile-main">
          <section className="profile-panel">
            <p className="app-eyebrow">NO GUEST IN THIS BROWSER</p>
            <h2 className="profile-panel-title">Pick a name, or bring one back.</h2>
            <p className="app-lede">
              CHAOS CLUB remembers your guest in this browser. Save a recovery key on your profile
              and the same nickname, scores and crews follow you to any device.
            </p>
            <div className="app-page-actions">
              <Link href="/join" className="app-btn app-btn-primary">
                Set a nickname
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
              <Link href="/recover" className="app-btn app-btn-ghost">
                <KeyRound aria-hidden="true" className="size-4" />
                Recover with a key
              </Link>
            </div>
          </section>
        </div>
      </div>
    );
  }

  if (currentError) {
    return (
      <div className="profile-grid">
        <div className="profile-main">
          <FormNotice tone={currentError.tone} title={currentError.title}>
            <p>{currentError.message}</p>
          </FormNotice>
          <div className="app-page-actions">
            <button type="button" className="app-btn app-btn-ghost" onClick={reload}>
              <RotateCw aria-hidden="true" className="size-4" />
              Try again
            </button>
            <Link href="/games" className="app-btn app-btn-primary">
              Back to games
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const stats = current?.history.stats;
  const matches = current?.history.matches ?? [];
  const crews = current?.history.crews ?? [];
  const claimed = current?.account.claimed ?? false;
  const favourite = stats?.favouriteGame ? getGame(stats.favouriteGame) : undefined;

  return (
    <div className="profile-grid">
      <div className="profile-main">
        <Reveal>
          <section className="profile-panel profile-identity-panel" aria-labelledby="profile-identity">
            <div className="profile-identity">
              <Avatar name={guest.nickname} index={avatarIndex(guest.avatar)} size="lg" />
              <div>
                <p className="app-eyebrow">PLAYING AS</p>
                <h2 id="profile-identity" className="profile-identity-name">
                  {guest.nickname}
                </h2>
                <p className="profile-meta">
                  Guest since {formatDate(guest.createdAt)}
                  {stats?.lastPlayedAt ? ` · Last match ${formatDate(stats.lastPlayedAt)}` : ""}
                </p>
              </div>
              <span className="app-chip profile-status-chip">
                {claimed ? (
                  <>
                    <KeyRound aria-hidden="true" className="size-3.5" />
                    KEY SAVED
                  </>
                ) : (
                  "BROWSER ONLY"
                )}
              </span>
            </div>

            <div className="app-page-actions">
              <Link href="/join" className="app-btn app-btn-ghost app-btn-sm">
                Edit nickname
              </Link>
              <Link href="/create-room" className="app-btn app-btn-primary app-btn-sm">
                Create a room
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </section>
        </Reveal>

        <Reveal delay={0.05}>
          <section className="profile-panel" aria-labelledby="profile-lifetime">
            <div className="profile-panel-head">
              <div>
                <p className="app-eyebrow">LIFETIME</p>
                <h2 id="profile-lifetime" className="profile-panel-title">
                  The damage so far.
                </h2>
              </div>
              {favourite && (
                <span className="app-chip">
                  <Trophy aria-hidden="true" className="size-3.5" />
                  {favourite.name.toUpperCase()}
                </span>
              )}
            </div>

            <dl className="profile-stat-grid">
              <div className="profile-stat">
                <dt>Matches</dt>
                <dd>{stats?.matches ?? 0}</dd>
              </div>
              <div className="profile-stat">
                <dt>Points</dt>
                <dd>{(stats?.points ?? 0).toLocaleString("en-US")}</dd>
              </div>
              <div className="profile-stat">
                <dt>Match wins</dt>
                <dd>{stats?.wins ?? 0}</dd>
              </div>
              <div className="profile-stat">
                <dt>Round wins</dt>
                <dd>{stats?.roundWins ?? 0}</dd>
              </div>
              <div className="profile-stat">
                <dt>Answers</dt>
                <dd>{stats?.answers ?? 0}</dd>
              </div>
              <div className="profile-stat">
                <dt>Avg response</dt>
                <dd>{((stats?.avgResponseMs ?? 0) / 1000).toFixed(1)}s</dd>
              </div>
            </dl>

            {!stats?.matches && (
              <p className="profile-empty">
                No finished matches yet. Play one and this page starts keeping score.
              </p>
            )}
          </section>
        </Reveal>

        <Reveal delay={0.1}>
          <section className="profile-panel" aria-labelledby="profile-history">
            <div className="profile-panel-head">
              <div>
                <p className="app-eyebrow">MATCH HISTORY</p>
                <h2 id="profile-history" className="profile-panel-title">
                  Last {matches.length || 0} finishes.
                </h2>
              </div>
            </div>

            {matches.length === 0 ? (
              <p className="profile-empty">
                Finished matches land here with your place, score and the crew you played for.
              </p>
            ) : (
              <ul className="profile-history">
                {matches.map((match) => (
                  <li key={`${match.code}-${match.finishedAt}`} className="profile-match">
                    <span
                      className="profile-place"
                      data-podium={match.place <= 3 ? "true" : undefined}
                    >
                      {ordinal(match.place)}
                    </span>
                    <div className="profile-match-body">
                      <p className="profile-match-name">
                        <Link href={`/room/${match.code}`}>
                          {getGame(match.gameSlug)?.name ?? match.gameSlug}
                        </Link>
                        <span className="profile-match-code">{match.code}</span>
                      </p>
                      <p className="profile-match-meta">
                        {formatDate(match.finishedAt)} · {match.playerCount} players
                        {match.crewName ? ` · ${match.crewName}` : ""}
                      </p>
                    </div>
                    <p className="profile-match-score">
                      {match.score.toLocaleString("en-US")}
                      <span>
                        {match.roundWins} {match.roundWins === 1 ? "round" : "rounds"}
                      </span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </Reveal>
      </div>

      <div className="profile-side">
        <Reveal delay={0.05}>
          <section className="profile-panel profile-key-panel" aria-labelledby="profile-key">
            <div className="profile-panel-head">
              <div>
                <p className="app-eyebrow">RECOVERY KEY</p>
                <h2 id="profile-key" className="profile-panel-title">
                  {claimed ? "Your way back in." : "Keep this guest."}
                </h2>
              </div>
            </div>

            {notice && (
              <FormNotice tone={notice.tone} title={notice.title}>
                <p>{notice.message}</p>
              </FormNotice>
            )}

            {pendingKey ? (
              <div className="profile-key-reveal" role="status">
                <p className="profile-key-label">SHOWN ONCE — SAVE IT NOW</p>
                <p className="profile-key" aria-label="Your recovery key">
                  {formatRecoveryKey(pendingKey)}
                </p>
                <div className="profile-key-actions">
                  <button type="button" className="app-btn app-btn-ghost app-btn-sm" onClick={copyKey}>
                    {copied ? (
                      <>
                        <Check aria-hidden="true" className="size-4" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy aria-hidden="true" className="size-4" />
                        Copy key
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="app-btn app-btn-lime app-btn-sm"
                    onClick={() => {
                      setPendingKey(null);
                      setCopied(false);
                    }}
                  >
                    I&apos;ve saved it
                  </button>
                </div>
                <p className="profile-key-warning">
                  We store a scrambled fingerprint, not the key. Nobody — including us — can show it
                  again or email it to you.
                </p>
              </div>
            ) : (
              <>
                <p className="profile-copy">
                  {claimed
                    ? "This profile is recoverable on any device with your key. Rotate it if you think someone else has seen it — the old key stops working immediately."
                    : "Right now this guest lives in this browser only. Clear your cookies and the nickname, scores and crews go with it. A recovery key keeps them."}
                </p>

                {claimed && (
                  <dl className="profile-key-dates">
                    <div>
                      <dt>Saved</dt>
                      <dd>{formatDate(current?.account.createdAt ?? null)}</dd>
                    </div>
                    <div>
                      <dt>Last rotated</dt>
                      <dd>{formatDate(current?.account.rotatedAt ?? null)}</dd>
                    </div>
                  </dl>
                )}

                {confirming === "rotate" ? (
                  <div className="profile-confirm">
                    <p>Rotate now? The key you already saved stops working straight away.</p>
                    <div className="profile-confirm-actions">
                      <button
                        type="button"
                        className="app-btn app-btn-primary app-btn-sm"
                        onClick={() => requestKey("/api/account/rotate")}
                        disabled={busy === "rotate"}
                      >
                        {busy === "rotate" ? (
                          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                        ) : (
                          <RotateCw aria-hidden="true" className="size-4" />
                        )}
                        Rotate key
                      </button>
                      <button
                        type="button"
                        className="app-btn app-btn-ghost app-btn-sm"
                        onClick={() => setConfirming(null)}
                      >
                        Keep current key
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="profile-key-actions">
                    {claimed ? (
                      <button
                        type="button"
                        className="app-btn app-btn-ghost"
                        onClick={() => setConfirming("rotate")}
                        disabled={busy !== null}
                      >
                        <RotateCw aria-hidden="true" className="size-4" />
                        Rotate key
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="app-btn app-btn-primary"
                        onClick={() => requestKey("/api/account")}
                        disabled={busy !== null || !current}
                      >
                        {busy === "claim" ? (
                          <>
                            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                            Saving key…
                          </>
                        ) : (
                          <>
                            <KeyRound aria-hidden="true" className="size-4" />
                            Save a recovery key
                          </>
                        )}
                      </button>
                    )}
                    <Link href="/recover" className="app-btn app-btn-ghost">
                      Recover on another device
                    </Link>
                  </div>
                )}
              </>
            )}
          </section>
        </Reveal>

        <Reveal delay={0.1}>
          <section className="profile-panel" aria-labelledby="profile-crews">
            <div className="profile-panel-head">
              <div>
                <p className="app-eyebrow">CREWS</p>
                <h2 id="profile-crews" className="profile-panel-title">
                  Your people.
                </h2>
              </div>
              <Link href="/crews" className="app-btn app-btn-ghost app-btn-sm">
                All crews
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </div>

            {crews.length === 0 ? (
              <div className="profile-empty">
                <p>
                  No crews yet. Crews keep a shared leaderboard for the group chat you actually play
                  with.
                </p>
                <Link href="/crews" className="app-btn app-btn-primary app-btn-sm">
                  Start or join a crew
                </Link>
              </div>
            ) : (
              <ul className="profile-crews">
                {crews.map((crew) => (
                  <li key={crew.code}>
                    <Link href={`/crews/${crew.code}`} className="profile-crew">
                      <Avatar name={crew.name} index={avatarIndex(crew.emblem)} size="sm" />
                      <span className="profile-crew-body">
                        <span className="profile-crew-name">{crew.name}</span>
                        <span className="profile-match-meta">
                          {crew.code} · {crew.memberCount}{" "}
                          {crew.memberCount === 1 ? "member" : "members"}
                        </span>
                      </span>
                      <span className="app-chip">{crew.role.toUpperCase()}</span>
                      <ArrowUpRight aria-hidden="true" className="size-4" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </Reveal>

        <Reveal delay={0.15}>
          <section className="profile-panel profile-danger-panel" aria-labelledby="profile-browser">
            <p className="app-eyebrow">THIS BROWSER</p>
            <h2 id="profile-browser" className="profile-panel-title profile-panel-title-sm">
              Clear the saved guest.
            </h2>
            <p className="profile-copy">
              {claimed
                ? "Signing out only clears this browser. Your key brings the profile back."
                : "Without a recovery key this cannot be undone — the nickname and its history stay behind."}
            </p>

            {confirming === "signout" ? (
              <div className="profile-confirm profile-confirm--danger">
                <p>Clear {guest.nickname} from this browser?</p>
                <div className="profile-confirm-actions">
                  <button
                    type="button"
                    className="app-btn app-btn-primary app-btn-sm"
                    onClick={clearBrowser}
                    disabled={busy === "signout"}
                  >
                    {busy === "signout" ? (
                      <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                    ) : (
                      <LogOut aria-hidden="true" className="size-4" />
                    )}
                    Clear guest
                  </button>
                  <button
                    type="button"
                    className="app-btn app-btn-ghost app-btn-sm"
                    onClick={() => setConfirming(null)}
                  >
                    Stay signed in
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="app-btn app-btn-ghost app-btn-sm"
                onClick={() => setConfirming("signout")}
                disabled={busy !== null}
              >
                <LogOut aria-hidden="true" className="size-4" />
                Clear this browser
              </button>
            )}
          </section>
        </Reveal>
      </div>
    </div>
  );
}