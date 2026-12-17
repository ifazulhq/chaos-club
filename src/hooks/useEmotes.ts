"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";

import { playCue } from "@/lib/sound";
import { supabaseBrowser } from "@/lib/supabase/browser";

export type Emote = {
  id: string;
  guestId: string;
  nickname: string;
  emote: string;
  x: number;
  at: number;
};

const LIFETIME = 2600;
const SEND_COOLDOWN = 700;

export function useEmotes(code: string, selfGuestId: string) {
  const [emotes, setEmotes] = useState<Emote[]>([]);
  const [ready, setReady] = useState(false);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const lastSent = useRef(0);

  const push = useCallback((item: Emote) => {
    setEmotes((prev) => [...prev.slice(-7), item]);
  }, []);

  useEffect(() => {
    const client = supabaseBrowser();
    if (!client) return;

    const channel = client.channel(`room:${code}:emotes`, {
      config: { broadcast: { self: false } },
    });
    channel.on("broadcast", { event: "emote" }, ({ payload }) => {
      const data = payload as { guestId: string; nickname: string; emote: string };
      push({
        id: `${data.guestId}:${Date.now()}:${Math.random()}`,
        guestId: data.guestId,
        nickname: data.nickname,
        emote: data.emote,
        x: 8 + Math.random() * 84,
        at: Date.now(),
      });
      playCue("emote");
    });
    channel.subscribe((state) => {
      if (state === "SUBSCRIBED") setReady(true);
      else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT" || state === "CLOSED") {
        setReady(false);
      }
    });
    channelRef.current = channel;

    const prune = setInterval(() => {
      setEmotes((prev) => {
        const next = prev.filter((emote) => Date.now() - emote.at < LIFETIME);
        return next.length === prev.length ? prev : next;
      });
    }, 500);

    return () => {
      clearInterval(prune);
      channelRef.current = null;
      void client.removeChannel(channel);
    };
  }, [code, push]);

  const send = useCallback(
    (emote: string, nickname: string) => {
      const now = Date.now();
      if (now - lastSent.current < SEND_COOLDOWN) return false;
      lastSent.current = now;
      push({
        id: `${selfGuestId}:${now}:${Math.random()}`,
        guestId: selfGuestId,
        nickname,
        emote,
        x: 8 + Math.random() * 84,
        at: now,
      });
      void channelRef.current?.send({
        type: "broadcast",
        event: "emote",
        payload: { guestId: selfGuestId, nickname, emote },
      });
      return true;
    },
    [selfGuestId, push],
  );

  return { emotes, send, ready };
}