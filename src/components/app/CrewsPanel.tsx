"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowUpRight, KeyRound, LoaderCircle, Plus, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Reveal } from "@/components/animations/Reveal";
import { FormNotice } from "@/components/app/FormNotice";
import { useGuest } from "@/components/app/GuestProvider";
import { Avatar } from "@/components/ui/Avatar";
import { AVATARS, avatarIndex } from "@/config/avatars";
import type { AccountState, GuestCrew } from "@/lib/accounts/types";
import {
  createCrewSchema,
  joinCrewSchema,
  type CreateCrewInput,
  type JoinCrewInput,
} from "@/lib/crews/types";
import { cn } from "@/lib/utils";

type Notice = { tone: "warn" | "error"; title: string; message: string } | null;

type CrewsData = { account: AccountState; crews: GuestCrew[] };

type AccountResponse = {
  account?: AccountState;
  history?: { crews?: GuestCrew[] };
  error?: string;
};

type CrewResponse = { crew?: { code?: string }; error?: string };

function noticeFor(
  status: number,
  title: string,
  message: string | undefined,
): NonNullable<Notice> {
  if (status === 503) {
    return {
      tone: "warn",
      title: "CREWS AREN'T LIVE YET",
      message: message ?? "The crew server isn't connected.",
    };
  }
  if (status === 429) {
    return {
      tone: "warn",
      title: "TOO MANY ATTEMPTS",
      message: message ?? "Give it a minute and try again.",
    };
  }
  if (status === 403) {
    return {
      tone: "warn",
      title: "RECOVERY KEY NEEDED",
      message: message ?? "Save a recovery key first.",
    };
  }
  if (status === 409) {
    return { tone: "warn", title: "CREW IS FULL", message: message ?? "That crew is full." };
  }
  return {
    tone: "error",
    title,
    message: message ?? "Something went wrong. Try again.",
  };
}

export function CrewsPanel() {
  const router = useRouter();
  const { guest, loading: guestLoading } = useGuest();
  const [data, setData] = useState<(CrewsData & { guestId: string }) | null>(null);
  const [loadError, setLoadError] = useState<{
    guestId: string;
    notice: NonNullable<Notice>;
  } | null>(null);
  const [createNotice, setCreateNotice] = useState<Notice>(null);
  const [joinNotice, setJoinNotice] = useState<Notice>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const guestId = guest?.id ?? null;

  const createForm = useForm<CreateCrewInput>({
    resolver: zodResolver(createCrewSchema),
    defaultValues: { name: "", emblem: "violet" },
  });
  const emblem = useWatch({ control: createForm.control, name: "emblem" });

  const joinForm = useForm<JoinCrewInput>({
    resolver: zodResolver(joinCrewSchema),
    defaultValues: { code: "" },
  });

  useEffect(() => {
    if (!guestId) return;

    let active = true;

    fetch("/api/account", { cache: "no-store" })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as
          | (AccountResponse & { error?: string })
          | null;
        if (!active) return;

        if (!response.ok || !payload?.account || !payload.history?.crews) {
          setLoadError({
            guestId,
            notice:
              response.status === 503
                ? {
                    tone: "warn",
                    title: "CREWS AREN'T LIVE YET",
                    message: payload?.error ?? "The crew server isn't connected.",
                  }
                : {
                    tone: "error",
                    title: "COULDN'T LOAD YOUR CREWS",
                    message: payload?.error ?? "Something went wrong. Try again.",
                  },
          });
          return;
        }

        setLoadError(null);
        setData({
          guestId,
          account: payload.account,
          crews: payload.history.crews,
        });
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

  const onCreate = createForm.handleSubmit(async (values) => {
    setCreateNotice(null);
    try {
      const response = await fetch("/api/crews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const payload = (await response.json().catch(() => null)) as CrewResponse | null;

      if (response.ok && payload?.crew?.code) {
        router.push(`/crews/${payload.crew.code}`);
        return;
      }

      setCreateNotice(noticeFor(response.status, "CREW NOT CREATED", payload?.error));
    } catch {
      setCreateNotice({
        tone: "error",
        title: "NETWORK ERROR",
        message: "Check your connection and try again.",
      });
    }
  });

  const onJoin = joinForm.handleSubmit(async (values) => {
    setJoinNotice(null);
    try {
      const response = await fetch("/api/crews/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: values.code }),
      });
      const payload = (await response.json().catch(() => null)) as CrewResponse | null;

      if (response.ok && payload?.crew?.code) {
        router.push(`/crews/${payload.crew.code}`);
        return;
      }

      setJoinNotice(noticeFor(response.status, "CREW NOT JOINED", payload?.error));
    } catch {
      setJoinNotice({
        tone: "error",
        title: "NETWORK ERROR",
        message: "Check your connection and try again.",
      });
    }
  });

  const current = data && data.guestId === guestId ? data : null;
  const currentError = loadError && loadError.guestId === guestId ? loadError.notice : null;

  if (guestLoading || (guestId && !current && !currentError)) {
    return (
      <div className="crew-grid" aria-busy="true">
        <p className="sr-only">Loading your crews</p>
        <div className="crew-main">
          <div className="crew-panel crew-skeleton" aria-hidden="true" />
        </div>
        <div className="crew-side">
          <div className="crew-panel crew-skeleton" aria-hidden="true" />
        </div>
      </div>
    );
  }

  if (!guest) {
    return (
      <div className="crew-grid">
        <div className="crew-main">
          <section className="crew-panel">
            <p className="app-eyebrow">NO GUEST IN THIS BROWSER</p>
            <h2 className="crew-panel-title">Pick a name first.</h2>
            <p className="app-lede">
              Crews hang off your guest. Set a nickname to start or join one — or bring an existing
              guest back with its recovery key.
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
      <div className="crew-grid">
        <div className="crew-main">
          <FormNotice tone={currentError.tone} title={currentError.title}>
            <p>{currentError.message}</p>
          </FormNotice>
          <div className="app-page-actions">
            <button
              type="button"
              className="app-btn app-btn-ghost"
              onClick={() => setReloadToken((token) => token + 1)}
            >
              Try again
            </button>
            <Link href="/profile" className="app-btn app-btn-primary">
              Open your profile
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const claimed = current?.account.claimed ?? false;
  const crews = current?.crews ?? [];

  return (
    <div className="crew-grid">
      <div className="crew-main">
        <Reveal>
          <section className="crew-panel" aria-labelledby="crews-mine">
            <div className="crew-panel-head">
              <div>
                <p className="app-eyebrow">YOUR CREWS</p>
                <h2 id="crews-mine" className="crew-panel-title">
                  {crews.length === 0
                    ? "No crew yet."
                    : `${crews.length} ${crews.length === 1 ? "crew" : "crews"} strong.`}
                </h2>
              </div>
              <span className="app-chip">
                <Users aria-hidden="true" className="size-3.5" />
                {guest.nickname.toUpperCase()}
              </span>
            </div>

            {crews.length === 0 ? (
              <p className="crew-empty">
                Crews keep a shared leaderboard for the group chat you actually play with. Join one
                with its six-character code, or start your own on the right.
              </p>
            ) : (
              <ul className="crew-list">
                {crews.map((crew) => (
                  <li key={crew.code}>
                    <Link href={`/crews/${crew.code}`} className="crew-row">
                      <Avatar name={crew.name} index={avatarIndex(crew.emblem)} size="md" />
                      <span className="crew-row-body">
                        <span className="crew-row-name">{crew.name}</span>
                        <span className="crew-row-meta">
                          {crew.code} · {crew.memberCount}{" "}
                          {crew.memberCount === 1 ? "member" : "members"} · crew board
                        </span>
                      </span>
                      <span className="app-chip">{crew.role.toUpperCase()}</span>
                      <ArrowUpRight aria-hidden="true" className="size-4 crew-row-arrow" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </Reveal>

        <Reveal delay={0.1}>
          <section className="crew-panel" aria-labelledby="crews-join">
            <div className="crew-panel-head">
              <div>
                <p className="app-eyebrow">JOIN WITH A CODE</p>
                <h2 id="crews-join" className="crew-panel-title">
                  Got a six-character invite?
                </h2>
              </div>
            </div>

            <form className="crew-form" onSubmit={onJoin} noValidate>
              <div className="app-field">
                <label className="app-label" htmlFor="crew-code">
                  Crew code
                </label>
                <input
                  id="crew-code"
                  className="app-input crew-code-input"
                  placeholder="ABC123"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  maxLength={8}
                  aria-invalid={Boolean(joinForm.formState.errors.code)}
                  {...joinForm.register("code")}
                />
                {joinForm.formState.errors.code && (
                  <p className="app-error-text">{joinForm.formState.errors.code.message}</p>
                )}
              </div>

              {joinNotice && (
                <FormNotice tone={joinNotice.tone} title={joinNotice.title}>
                  <p>{joinNotice.message}</p>
                </FormNotice>
              )}

              <button
                type="submit"
                className="app-btn app-btn-ghost app-submit"
                disabled={joinForm.formState.isSubmitting}
              >
                {joinForm.formState.isSubmitting ? (
                  <>
                    <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                    Joining…
                  </>
                ) : (
                  "Join crew"
                )}
              </button>
            </form>
          </section>
        </Reveal>
      </div>

      <div className="crew-side">
        {claimed ? (
          <Reveal delay={0.05}>
            <section className="crew-panel" aria-labelledby="crews-start">
              <div className="crew-panel-head">
                <div>
                  <p className="app-eyebrow">START A CREW</p>
                  <h2 id="crews-start" className="crew-panel-title">
                    Give the group chat a badge.
                  </h2>
                </div>
              </div>

              <form className="crew-form" onSubmit={onCreate} noValidate>
                <div className="app-field">
                  <label className="app-label" htmlFor="crew-name">
                    Crew name
                  </label>
                  <input
                    id="crew-name"
                    className="app-input"
                    placeholder="The Regulars"
                    maxLength={24}
                    autoComplete="off"
                    aria-invalid={Boolean(createForm.formState.errors.name)}
                    {...createForm.register("name")}
                  />
                  {createForm.formState.errors.name && (
                    <p className="app-error-text">{createForm.formState.errors.name.message}</p>
                  )}
                </div>

                <div className="app-field">
                  <span className="app-label">Emblem</span>
                  <div className="crew-emblem-picker" role="radiogroup" aria-label="Crew emblem">
                    {AVATARS.map((option) => {
                      const selected = option.id === emblem;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-label={option.label}
                          title={option.label}
                          className={cn("crew-emblem-option", selected && "is-selected")}
                          onClick={() =>
                            createForm.setValue("emblem", option.id, { shouldValidate: true })
                          }
                        >
                          <Avatar name={option.label} index={avatarIndex(option.id)} size="sm" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {createNotice && (
                  <FormNotice tone={createNotice.tone} title={createNotice.title}>
                    <p>{createNotice.message}</p>
                  </FormNotice>
                )}

                <button
                  type="submit"
                  className="app-btn app-btn-primary app-submit"
                  disabled={createForm.formState.isSubmitting}
                >
                  {createForm.formState.isSubmitting ? (
                    <>
                      <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                      Starting crew…
                    </>
                  ) : (
                    <>
                      Start crew
                      <Plus aria-hidden="true" className="size-4" />
                    </>
                  )}
                </button>
              </form>
            </section>
          </Reveal>
        ) : (
          <Reveal delay={0.05}>
            <section className="crew-panel crew-key-panel" aria-labelledby="crews-key">
              <p className="app-eyebrow">BEFORE YOU START A CREW</p>
              <h2 id="crews-key" className="crew-panel-title">
                Keep the guest first.
              </h2>
              <p className="crew-copy">
                Clearing this browser clears a guest without a key — and the crews it belongs to.
                Save a recovery key on your profile, then start as many crews as you like.
              </p>
              <div className="app-page-actions">
                <Link href="/profile" className="app-btn app-btn-lime">
                  Save a recovery key
                </Link>
              </div>
            </section>
          </Reveal>
        )}

      </div>
    </div>
  );
}
