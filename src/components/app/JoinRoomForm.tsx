"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { FormNotice } from "@/components/app/FormNotice";
import { useGuest } from "@/components/app/GuestProvider";
import { IdentityFields } from "@/components/app/IdentityFields";
import { joinRoomSchema, type JoinRoomInput } from "@/lib/validation";

type SubmitStatus = {
  tone: "warn" | "error";
  title: string;
  message: string;
  detail?: string;
} | null;

export function JoinRoomForm() {
  const router = useRouter();
  const { guest, save } = useGuest();
  const [status, setStatus] = useState<SubmitStatus>(null);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<JoinRoomInput>({
    resolver: zodResolver(joinRoomSchema),
    defaultValues: { code: "", nickname: "", avatar: "violet" },
  });

  const code = useWatch({ control, name: "code" });
  const nickname = useWatch({ control, name: "nickname" });
  const avatar = useWatch({ control, name: "avatar" });

  useEffect(() => {
    if (!guest) return;
    setValue("nickname", guest.nickname);
    setValue("avatar", guest.avatar);
  }, [guest, setValue]);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("code");
    if (!requested) return;
    const cleaned = requested.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    setValue("code", cleaned);
  }, [setValue]);

  const codeField = register("code", {
    onChange: (event) => {
      const cleaned = String(event.target.value)
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 6);
      setValue("code", cleaned, { shouldValidate: false });
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setStatus(null);

    const saved = await save({ nickname: values.nickname, avatar: values.avatar });
    if (!saved.ok) {
      setStatus({ tone: "error", title: "GUEST PROFILE NOT SAVED", message: saved.error });
      return;
    }

    try {
      const response = await fetch("/api/rooms/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: values.code }),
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
            "Your guest profile is saved. Joining rooms switches on when the backend is connected.",
        });
        return;
      }

      setStatus({
        tone: "error",
        title: "COULDN'T JOIN",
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
          <label className="app-label" htmlFor="code">
            <span className="app-label-index">01</span> Room code
          </label>
          <input
            id="code"
            className="app-input app-code-input"
            placeholder="CH4OS7"
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            maxLength={6}
            aria-invalid={Boolean(errors.code)}
            aria-describedby={errors.code ? "code-error" : "code-hint"}
            {...codeField}
          />
          {errors.code ? (
            <p id="code-error" className="app-error-text">
              {errors.code.message}
            </p>
          ) : (
            <p id="code-hint" className="app-hint">
              Six letters or numbers. Ask the host for theirs.
            </p>
          )}
          <p className="app-code-status" aria-live="polite">
            {code.length === 6 ? "Code looks good." : `${code.length}/6 characters`}
          </p>
        </div>

        <div className="app-field">
          <span className="app-label">
            <span className="app-label-index">02</span> Your guest
          </span>
          <IdentityFields
            nicknameField={register("nickname")}
            nicknameError={errors.nickname?.message}
            nickname={nickname}
            avatar={avatar}
            onAvatarChange={(next) => setValue("avatar", next, { shouldValidate: true })}
          />
        </div>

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
              Joining room…
            </>
          ) : (
            <>
              Join room
              <ArrowRight aria-hidden="true" className="size-4" />
            </>
          )}
        </button>
        <p className="app-fineprint">
          The host starts the game. You just need the code and a name worth roasting.
        </p>
      </form>

      <aside className="app-preview" aria-label="How joining works">
        <div className="app-preview-top">
          <p className="app-eyebrow">HOW JOINING WORKS</p>
          <span className="app-chip">6 CHARACTERS</span>
        </div>

        <ol className="app-mini-steps">
          <li>
            <span>01</span>
            <div>
              <p>Enter the code</p>
              <p>One code for the whole group chat. Uppercase or not.</p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <p>Pick a name</p>
              <p>Your guest profile is remembered in this browser.</p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <p>Wait for the host</p>
              <p>The room shows who is in and who is still pretending to be busy.</p>
            </div>
          </li>
        </ol>

        <p className="app-preview-note">
          Joining never creates a new room. If the code is wrong, the server says so.
        </p>

        <p className="app-build-note">
          <span aria-hidden="true" className="live-dot" />
          Rooms are live — guest profiles, presence and server-counted scores included.
        </p>
      </aside>
    </div>
  );
}
