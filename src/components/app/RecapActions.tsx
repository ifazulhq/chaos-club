"use client";

import { Check, Download, Link2, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type RecapActionsProps = {
  code: string;
  gameName: string;
  headline: string;
};

type FeedbackKind = "copied" | "shared" | "downloaded" | "failed";
type FeedbackSource = "copy" | "share" | "download";
type Feedback = { kind: FeedbackKind; source: FeedbackSource } | null;

function cardSourceUrl() {
  const meta =
    document.querySelector<HTMLMetaElement>('meta[property="og:image"]')?.content ??
    document.querySelector<HTMLMetaElement>('meta[name="twitter:image"]')?.content;
  if (!meta) return null;
  const parsed = new URL(meta, window.location.origin);
  return new URL(`${parsed.pathname}${parsed.search}`, window.location.origin).toString();
}

export function RecapActions({ code, gameName, headline }: RecapActionsProps) {
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [saving, setSaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function flash(kind: FeedbackKind, source: FeedbackSource) {
    setFeedback({ kind, source });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setFeedback(null), 2600);
  }

  function shareUrl() {
    return new URL(`/results/${code}`, window.location.origin).toString();
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl());
      flash("copied", "copy");
    } catch {
      flash("failed", "copy");
    }
  }

  async function shareRecap() {
    const url = shareUrl();
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `CHAOS CLUB · ${gameName} recap`,
          text: headline,
          url,
        });
        flash("shared", "share");
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    await copyLink();
  }

  async function downloadCard() {
    const source = cardSourceUrl();
    if (!source) {
      flash("failed", "download");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch(source);
      if (!response.ok) throw new Error(`Card request failed: ${response.status}`);
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `chaos-club-recap-${code}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
      flash("downloaded", "download");
    } catch {
      flash("failed", "download");
    } finally {
      setSaving(false);
    }
  }

  const copied = feedback?.source === "copy" && feedback.kind === "copied";
  const copyLabel =
    feedback?.source === "copy" ? (copied ? "Link copied" : "Copy failed") : "Copy link";
  const saved = feedback?.source === "download" && feedback.kind === "downloaded";
  const downloadLabel = saving ? "Saving…" : saved ? "Card saved" : "Download card";

  const status =
    feedback?.kind === "copied"
      ? "Recap link copied to clipboard."
      : feedback?.kind === "shared"
        ? "Recap shared."
        : feedback?.kind === "downloaded"
          ? "Recap card downloaded."
          : feedback?.kind === "failed"
            ? "That didn't work. Try again."
            : "";

  return (
    <div className="recap-actions">
      <button type="button" className="app-btn app-btn-primary" onClick={shareRecap}>
        <Share2 aria-hidden="true" className="size-4" />
        Share recap
      </button>
      <button type="button" className="app-btn app-btn-ghost" onClick={copyLink}>
        {copied ? (
          <Check aria-hidden="true" className="size-4" />
        ) : (
          <Link2 aria-hidden="true" className="size-4" />
        )}
        {copyLabel}
      </button>
      <button
        type="button"
        className="app-btn app-btn-ghost"
        onClick={downloadCard}
        disabled={saving}
      >
        {saved ? (
          <Check aria-hidden="true" className="size-4" />
        ) : (
          <Download aria-hidden="true" className="size-4" />
        )}
        {downloadLabel}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {status}
      </span>
    </div>
  );
}
