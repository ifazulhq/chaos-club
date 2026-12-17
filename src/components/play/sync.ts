"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { supabaseBrowser } from "@/lib/supabase/browser";
import type { RoomSnapshot, RoomStatus } from "@/lib/rooms/types";

export type Connection = "connecting" | "live" | "polling" | "offline";

export const CONNECTION_LABEL: Record<Connection, string> = {
  connecting: "Connecting",
  live: "Live updates",
  polling: "Auto-refresh",
  offline: "Polling fallback",
};

export function useRoomSync(
  code: string,
  initialSnapshot: RoomSnapshot,
  onRematch?: (newCode: string) => void,
) {
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [clockOffset, setClockOffset] = useState(
    () => Date.parse(initialSnapshot.room.serverTime) - Date.now(),
  );
  const [connection, setConnection] = useState<Connection>("connecting");
  const [fatal, setFatal] = useState<string | null>(null);

  const inFlight = useRef(false);
  const mounted = useRef(true);
  const rematchRef = useRef(onRematch);

  useEffect(() => {
    rematchRef.current = onRematch;
  }, [onRematch]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;

    try {
      const response = await fetch(`/api/rooms/${code}`, { cache: "no-store" });
      if (!mounted.current) return;

      if (response.ok) {
        const next = (await response.json()) as RoomSnapshot;
        setSnapshot(next);
        setClockOffset(Date.parse(next.room.serverTime) - Date.now());
        return;
      }

      if (response.status === 403) {
        setFatal("You're not in this room anymore.");
        return;
      }

      if (response.status === 404) {
        setFatal("This room no longer exists.");
      }
    } catch {
      if (mounted.current) setConnection("offline");
    } finally {
      inFlight.current = false;
    }
  }, [code]);

  const tick = useCallback(async () => {
    try {
      const response = await fetch(`/api/rooms/${code}/tick`, { method: "POST" });
      if (!response.ok) return;
      const data = (await response.json()) as { changed?: boolean };
      if (data.changed) await refresh();
    } catch {
      // Realtime and the snapshot poll recover from a missed tick.
    }
  }, [code, refresh]);

  const heartbeat = useCallback(async () => {
    try {
      await fetch(`/api/rooms/${code}/heartbeat`, { method: "POST" });
    } catch {
      // Presence catches up on the next heartbeat.
    }
  }, [code]);

  const terminal =
    snapshot.room.status === "FINISHED" || snapshot.room.status === "CANCELLED";
  const active = !fatal && !terminal;

  useEffect(() => {
    if (!active) return;

    const primer = setTimeout(() => {
      void heartbeat().then(() => refresh());
    }, 0);
    const snapshotTimer = setInterval(() => void refresh(), 5000);
    const tickTimer = setInterval(() => void tick(), 2000);
    const heartbeatTimer = setInterval(() => void heartbeat(), 15000);

    return () => {
      clearTimeout(primer);
      clearInterval(snapshotTimer);
      clearInterval(tickTimer);
      clearInterval(heartbeatTimer);
    };
  }, [active, refresh, tick, heartbeat]);

  useEffect(() => {
    if (fatal) return;

    const client = supabaseBrowser();
    if (!client) {
      const fallback = setTimeout(() => setConnection("polling"), 0);
      return () => clearTimeout(fallback);
    }

    let disposed = false;

    const channel = client
      .channel(`room:${code}`, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "room:update" }, () => {
        void refresh();
      })
      .on("broadcast", { event: "room:rematch" }, (message) => {
        const next = (message.payload as { code?: unknown })?.code;
        if (typeof next === "string" && next) rematchRef.current?.(next);
      })
      .subscribe((state) => {
        if (disposed) return;
        if (state === "SUBSCRIBED") {
          setConnection("live");
          void refresh();
        } else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT" || state === "CLOSED") {
          setConnection("offline");
        }
      });

    return () => {
      disposed = true;
      void client.removeChannel(channel);
    };
  }, [fatal, refresh, code]);

  useEffect(() => {
    if (!active) return;

    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const onOnline = () => void refresh();

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
    };
  }, [active, refresh]);

  return { snapshot, clockOffset, connection, fatal, refresh, tick };
}

export function useNow() {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const prime = setTimeout(() => setNow(Date.now()), 0);
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearTimeout(prime);
      clearInterval(timer);
    };
  }, []);

  return now;
}

export function remainingMs(
  deadlineAt: string | null,
  now: number | null,
  offset: number,
) {
  if (now === null || !deadlineAt) return null;
  const value = Date.parse(deadlineAt) - (now + offset);
  return Number.isFinite(value) ? Math.max(0, value) : null;
}

export function formatClock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function phaseDurationMs(
  status: RoomStatus,
  rules: RoomSnapshot["rules"],
): number | null {
  switch (status) {
    case "STARTING":
      return rules.countdownSeconds * 1000;
    case "ROUND_SUBMISSION":
      return rules.submissionSeconds * 1000;
    case "ROUND_REVEAL":
      return rules.revealSeconds * 1000;
    case "ROUND_SCORING":
      return rules.scoringSeconds * 1000;
    case "IN_PROGRESS":
      return rules.prepSeconds * 1000;
    default:
      return null;
  }
}
