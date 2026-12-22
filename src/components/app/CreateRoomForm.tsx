"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { FormNotice } from "@/components/app/FormNotice";
import { GameIcon } from "@/components/app/GameIcon";
import { useGuest } from "@/components/app/GuestProvider";
import { IdentityFields } from "@/components/app/IdentityFields";
import { GAMES, getGame } from "@/games/registry";
import type { GuestCrew } from "@/lib/accounts/types";
import { cn } from "@/lib/utils";
import { createRoomSchema, type CreateRoomInput } from "@/lib/validation";

type SubmitStatus = {
  tone: "warn" | "error";
  title: string;
  message: string;
  detail?: string;
} | null;

export function CreateRoomForm() {
  const router = useRouter();
  const { guest, save } = useGuest();
  const [status, setStatus] = useState<SubmitStatus>(null);
  const [crewState, setCrewState] = useState<{ guestId: string; crews: GuestCrew[] } | null>(
    null,
  );

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CreateRoomInput>({
    resolver: zodResolver(createRoomSchema),
    defaultValues: {
      nickname: "",
      avatar: "violet",
      game: "would-you-rather",
      maxPlayers: 8,
      crewCode: "",
    },
  });

  const nickname = useWatch({ control, name: "nickname" });
  const avatar = useWatch({ control, name: "avatar" });
  const gameSlug = useWatch({ control, name: "game" });
  const maxPlayers = useWatch({ control, name: "maxPlayers" });
  const crewCode = useWatch({ control, name: "crewCode" });
  const game = getGame(gameSlug) ?? GAMES[0];
  const crews = crewState && guest && crewState.guestId === guest.id ? crewState.crews : [];
  const selectedCrew = crews.find((crew) => crew.code === crewCode) ?? null;

  useEffect(() => {
    if (!guest) return;
    setValue("nickname", guest.nickname);
    setValue("avatar", guest.avatar);
  }, [guest, setValue]);

  useEffect(() => {
    if (!guest) return;

    let active = true;
    const requestedRaw = new URLSearchParams(window.location.search).get("crew");
    const requested = requestedRaw?.trim().toUpperCase() || null;

    fetch("/api/account", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return null;
        return (await response.json().catch(() => null)) as {
          history?: { crews?: GuestCrew[] };
        } | null;
      })
      .then((payload) => {
        if (!active || !payload?.history?.crews) return;
        setCrewState({ guestId: guest.id, crews: payload.history.crews });
        if (requested) {
          const match = payload.history.crews.find((crew) => crew.code === requested);
          if (match) setValue("crewCode", match.code);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [guest, setValue]);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("game");
    const match = GAMES.find((item) => item.slug === requested);
    if (!match) return;
    setValue("game", match.slug);
    setValue("maxPlayers", match.maxPlayers);
  }, [setValue]);

  function chooseGame(slug: string) {
    const next = getGame(slug);
    if (!next) return;
    setValue("game", next.slug, { shouldValidate: true });
    if (maxPlayers < next.minPlayers || maxPlayers > next.maxPlayers) {
      setValue("maxPlayers", next.maxPlayers, { shouldValidate: true });
    }
  }

  const onSubmit = handleSubmit(async (values) => {
    setStatus(null);

    const saved = await save({ nickname: values.nickname, avatar: values.avatar });
    if (!saved.ok) {
      setStatus({ tone: "error", title: "GUEST PROFILE NOT SAVED", message: saved.error });
      return;
    }

    try {
      const response = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          game: values.game,
          maxPlayers: values.maxPlayers,
          ...(values.crewCode?.trim() ? { crewCode: values.crewCode.trim() } : {}),
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        roomCode?: string;
        error?: string;
      } | null;

      if (response.ok && data?.roomCode) {
        router.push(`/room/${data.roomCode}`);
        return;
      }

      if (response.status === 503) {
        setStatus({
          tone: "warn",
          title: "ROOMS AREN'T LIVE YET",
          message: data?.error ?? "The game server isn't connected.",
          detail:
            "Your guest profile is saved. Room creation switches on when the backend is connected.",
        });
        return;
      }

      setStatus({
        tone: "error",
        title: "ROOM NOT CREATED",
        message: data?.error ?? "Something went wrong. Try again.",
      });
    } catch {
      setStatus({
        tone: "error",
        title: "NETWORK ERROR",
        message: "Check your connection and try again.",
      });
    }
  });

  return (
    <div className="app-form-layout">
      <form className="app-form" onSubmit={onSubmit} noValidate>
        <div className="app-field">
          <span className="app-label">
            <span className="app-label-index">01</span> Pick a game
          </span>
          <div className="app-game-options" role="radiogroup" aria-label="Game">
            {GAMES.map((item) => {
              const selected = item.slug === game.slug;
              return (
                <button
                  key={item.slug}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={cn("app-game-option", selected && "is-selected")}
                  data-tone={item.tone}
                  onClick={() => chooseGame(item.slug)}
                >
                  <GameIcon art={item.art} tone={item.tone} />
                  <span className="app-game-option-body">
                    <span className="app-game-option-name">{item.shortName}</span>
                    <span className="app-game-option-meta">{item.players}</span>
                  </span>
                  <span className="app-radio-dot" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="app-field">
          <div className="app-label-row">
            <label className="app-label" htmlFor="players">
              <span className="app-label-index">02</span> Player limit
            </label>
            <output className="app-range-value" htmlFor="players">
              {maxPlayers} players
            </output>
          </div>
          <input
            id="players"
            type="range"
            className="app-range"
            min={game.minPlayers}
            max={game.maxPlayers}
            step={1}
            aria-invalid={Boolean(errors.maxPlayers)}
            {...register("maxPlayers", { valueAsNumber: true })}
          />
          <div className="app-range-scale" aria-hidden="true">
            <span>{game.minPlayers}</span>
            <span>{game.maxPlayers}</span>
          </div>
          {errors.maxPlayers && <p className="app-error-text">{errors.maxPlayers.message}</p>}
          <p className="app-hint">{game.name} works best with a full room, but never more than 8.</p>
        </div>

        <div className="app-field">
          <span className="app-label">
            <span className="app-label-index">03</span> Your guest
          </span>
          <IdentityFields
            nicknameField={register("nickname")}
            nicknameError={errors.nickname?.message}
            nickname={nickname}
            avatar={avatar}
            onAvatarChange={(next) => setValue("avatar", next, { shouldValidate: true })}
          />
        </div>

        {crews.length > 0 && (
          <div className="app-field">
            <label className="app-label" htmlFor="crew">
              <span className="app-label-index">04</span> Play for a crew
            </label>
            <select id="crew" className="app-input app-select" {...register("crewCode")}>
              <option value="">No crew — solo chaos</option>
              {crews.map((crew) => (
                <option key={crew.code} value={crew.code}>
                  {crew.name} · {crew.code}
                </option>
              ))}
            </select>
            <p className="app-hint">
              {selectedCrew
                ? `Finished matches tag ${selectedCrew.name} and count toward its board.`
                : "Untagged rooms still count on the global board."}
            </p>
          </div>
        )}

        {status && (
          <FormNotice tone={status.tone} title={status.title}>
            <p>{status.message}</p>
            {status.detail && <p>{status.detail}</p>}
          </FormNotice>
        )}

        <button
          type="submit"
          className="app-btn app-btn-primary app-btn-lg app-submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
              Creating room…
            </>
          ) : (
            <>
              Create room
              <ArrowRight aria-hidden="true" className="size-4" />
            </>
          )}
        </button>
        <p className="app-fineprint">
          No account, no app store, no mercy. The room code is generated when you create it.
        </p>
      </form>

      <aside className="app-preview" aria-label="Room preview">
        <div className="app-preview-top">
          <p className="app-eyebrow">ROOM PREVIEW</p>
          <span className="app-chip" data-tone={game.tone}>
            {game.meta}
          </span>
        </div>

        <div className="app-preview-game">
          <GameIcon art={game.art} tone={game.tone} />
          <div>
            <p className="app-preview-name">{game.name}</p>
            <p className="app-preview-tagline">{game.tagline}</p>
          </div>
        </div>

        <dl className="app-preview-list">
          <div>
            <dt>Host</dt>
            <dd>{nickname.trim() || "You"}</dd>
          </div>
          <div>
            <dt>Players</dt>
            <dd>Up to {maxPlayers}</dd>
          </div>
          <div>
            <dt>Duration</dt>
            <dd>{game.duration}</dd>
          </div>
          {selectedCrew && (
            <div>
              <dt>Crew</dt>
              <dd>{selectedCrew.name}</dd>
            </div>
          )}
          <div>
            <dt>Room code</dt>
            <dd>Generated on create</dd>
          </div>
        </dl>

        <p className="app-preview-note">
          The server owns the clock, the answers and the score. The group chat supplies the chaos.
        </p>

        <p className="app-build-note">
          <span aria-hidden="true" className="live-dot" />
          Early build — guest profiles are live; rooms connect with the backend.
        </p>
      </aside>
    </div>
  );
}
