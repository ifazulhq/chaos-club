"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { SITE_URL } from "@/config/site";
import { useT } from "@/i18n/LocaleProvider";

const SAMPLE_CODE = "CH4OS7";
const INVITE_HOST = new URL(SITE_URL).host;

export function CopyRoomCode() {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => window.clearTimeout(timer.current);
  }, []);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(SAMPLE_CODE);
    } catch {
      const field = document.createElement("textarea");
      field.value = SAMPLE_CODE;
      field.setAttribute("readonly", "");
      field.style.position = "absolute";
      field.style.left = "-9999px";
      document.body.appendChild(field);
      field.select();
      document.execCommand("copy");
     document.body.removeChild(field);
    }

    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="invite-panel glass-card">
      <div className="invite-panel-top">
        <span className="mini-label">{t("invite.sampleLabel")}</span>
        <span className="invite-live">
          <span className="live-dot" aria-hidden="true" /> {t("invite.waiting")}
        </span>
      </div>

      <div className="invite-code-row">
        <span
          className="invite-code"
          aria-label={t("invite.sampleAria", { code: SAMPLE_CODE })}
        >
          {SAMPLE_CODE}
        </span>
        <button
          type="button"
          className="invite-copy"
          onClick={copyCode}
          data-copied={copied || undefined}
        >
          {copied ? (
            <Check aria-hidden="true" className="size-3.5" />
          ) : (
            <Copy aria-hidden="true" className="size-3.5" />
          )}
          {copied ? t("invite.copied") : t("invite.copy")}
        </button>
      </div>

      <span className="invite-link">{t("invite.link", { host: INVITE_HOST })}</span>
      <span role="status" className="sr-only">
        {copied ? t("invite.copiedStatus") : ""}
      </span>
    </div>
  );
}
