"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const VISITOR_KEY = "chaos-visitor";
const VISITOR_PATTERN = /^[A-Za-z0-9-]{8,64}$/;
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

function doNotTrackEnabled() {
  if (typeof navigator === "undefined") return true;
  const dnt =
    navigator.doNotTrack ??
    (window as typeof window & { doNotTrack?: string | null }).doNotTrack;
  return dnt === "1" || dnt === "yes";
}

function readOrCreateVisitorId(): string | null {
  try {
    const existing = window.localStorage.getItem(VISITOR_KEY);
    if (existing && VISITOR_PATTERN.test(existing)) return existing;
    const fresh = crypto.randomUUID();
    window.localStorage.setItem(VISITOR_KEY, fresh);
    return fresh;
  } catch {
    return null;
  }
}

function syncVisitorCookie(id: string) {
  try {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${VISITOR_KEY}=${encodeURIComponent(id)}; Path=/; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
  } catch {
    // Cookies may be blocked; page views still work without the server-side link.
  }
}

/**
 * First-party page-view beacon. Skips localhost (dev/test traffic) and
 * browsers that send Do Not Track. Visitor id is a random local UUID.
 */
export function AnalyticsTracker() {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || lastPath.current === pathname) return;
    lastPath.current = pathname;

    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") return;
    if (doNotTrackEnabled()) return;

    const visitorId = readOrCreateVisitorId();
    if (!visitorId) return;
    syncVisitorCookie(visitorId);

    const locale = document.documentElement.lang === "bn" ? "bn" : "en";
    void fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "page_view", path: pathname, visitorId, locale }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);

  return null;
}
