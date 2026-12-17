"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, KeyRound, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { FormNotice } from "@/components/app/FormNotice";
import { useGuest } from "@/components/app/GuestProvider";
import { RECOVERY_KEY_LENGTH } from "@/lib/accounts/key";
import { recoverSchema, type RecoverInput } from "@/lib/accounts/types";

type SubmitStatus = {
  tone: "warn" | "error";
  title: string;
  message: string;
  detail?: string;
} | null;

export function RecoverForm() {
  const router = useRouter();
  const { guest, refresh } = useGuest();
  const [status, setStatus] = useState<SubmitStatus>(null);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RecoverInput>({
    resolver: zodResolver(recoverSchema),
    defaultValues: { recoveryKey: "" },
  });

  const recoveryKey = useWatch({ control, name: "recoveryKey" });

  const keyField = register("recoveryKey", {
    onChange: (event) => {
      const cleaned = String(event.target.value)
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, RECOVERY_KEY_LENGTH);
      setValue("recoveryKey", cleaned, { shouldValidate: false });
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setStatus(null);

    try {
      const response = await fetch("/api/account/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await response.json().catch(() => null)) as {
        guest?: { nickname?: string };
        code?: string;
        error?: string;
      } | null;

      if (response.ok && data?.guest) {
        await refresh();
        router.push("/profile");
        return;
      }

      if (response.status === 429) {
        setStatus({
          tone: "warn",
          title: "TOO MANY ATTEMPTS",
          message: data?.error ?? "Give it a few minutes and try again.",
          detail: "Recovery is rate limited so nobody can guess keys in bulk.",
        });
        return;
      }

      if (response.status === 503) {
        setStatus({
          tone: "warn",
          title: "RECOVERY ISN'T LIVE YET",
          message: data?.error ?? "The account server isn't connected.",
        });
        return;
      }

      setStatus({
        tone: "error",
        title: "KEY NOT RECOGNISED",
        message: data?.error ?? "That recovery key doesn't match an account.",
        detail: "Check all 16 characters. Rotating a key retires the old one.",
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
          <label className="app-label" htmlFor="recovery-key">
            <span className="app-label-index">01</span> Recovery key
          </label>
          <input
            id="recovery-key"
            className="app-input recover-key-input"
            placeholder="7KQ2M9XW4RTB6YDH"
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            maxLength={RECOVERY_KEY_LENGTH + 8}
            aria-invalid={Boolean(errors.recoveryKey)}
            aria-describedby={errors.recoveryKey ? "recovery-key-error" : "recovery-key-hint"}
            {...keyField}
          />
          {errors.recoveryKey ? (
            <p id="recovery-key-error" className="app-error-text">
              {errors.recoveryKey.message}
            </p>
          ) : (
            <p id="recovery-key-hint" className="app-hint">
              The 16 characters you saved when you claimed this profile. Dashes and spaces are fine.
            </p>
          )}
          <p className="app-code-status" aria-live="polite">
            {recoveryKey.length === RECOVERY_KEY_LENGTH
              ? "Key looks complete."
              : `${recoveryKey.length}/${RECOVERY_KEY_LENGTH} characters`}
          </p>
        </div>

        {guest && (
          <FormNotice tone="warn" title="THIS BROWSER ALREADY HAS A GUEST">
            <p>
              You are playing as {guest.nickname}. Recovering replaces that profile in this browser —
              the other one stays reachable with its own key.
            </p>
          </FormNotice>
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
              Checking key…
            </>
          ) : (
            <>
              Recover profile
              <ArrowRight aria-hidden="true" className="size-4" />
            </>
          )}
        </button>
        <p className="app-fineprint">
          No email, no password, no reset link. The key is the account.
        </p>
      </form>

      <aside className="app-preview" aria-label="How recovery works">
        <div className="app-preview-top">
          <p className="app-eyebrow">HOW RECOVERY WORKS</p>
          <span className="app-chip">
            <KeyRound aria-hidden="true" className="size-3.5" />
            16 CHARACTERS
          </span>
        </div>

        <ol className="app-mini-steps">
          <li>
            <span>01</span>
            <div>
              <p>Find your key</p>
              <p>It was shown once, on the profile page, when you saved it.</p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <p>Paste it here</p>
              <p>Any device, any browser. Uppercase or lowercase both work.</p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <p>Pick up where you left off</p>
              <p>Nickname, lifetime scores, crews and match history come back.</p>
            </div>
          </li>
        </ol>

        <p className="app-preview-note">
          Lost the key and never saved it? That guest is gone — claim a new key on your next profile
          so it cannot happen twice.
        </p>
      </aside>
    </div>
  );
}