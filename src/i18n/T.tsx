"use client";

import { useT } from "@/i18n/LocaleProvider";
import type { MessageKey } from "@/i18n/messages";

/** Inline translator for server components that only need a text node. */
export function T({
  k,
  vars,
}: {
  k: MessageKey;
  vars?: Record<string, string | number>;
}) {
  const t = useT();
  return <>{t(k, vars)}</>;
}
