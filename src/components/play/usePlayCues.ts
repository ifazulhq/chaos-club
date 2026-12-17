"use client";

import { useEffect, useRef } from "react";

import { buzz } from "@/lib/haptics";
import { playCue } from "@/lib/sound";
import type { RoomSnapshot } from "@/lib/rooms/types";

export function usePlayCues(snapshot: RoomSnapshot, remaining: number | null) {
  const prevStatus = useRef(snapshot.room.status);
  const prevRound = useRef(snapshot.room.currentRound);
  const prevSubmitted = useRef(Boolean(snapshot.submission));
  const lastTickSecond = useRef<number | null>(null);

  useEffect(() => {
    const status = snapshot.room.status;
    const round = snapshot.room.currentRound;
    const submitted = Boolean(snapshot.submission);

    if (status !== prevStatus.current) {
      if (status === "ROUND_SUBMISSION") playCue("prompt");
      if (status === "ROUND_REVEAL") {
        playCue("reveal");
        buzz(20);
      }
      if (status === "ROUND_SCORING") {
        const mine = snapshot.scores.find((score) => score.guestId === snapshot.you.guestId);
        if (mine?.won) {
          playCue("win");
          buzz([30, 40, 30]);
        }
      }
      if (status === "FINISHED") {
        playCue("win");
        buzz([40, 60, 40, 60, 80]);
      }
      prevStatus.current = status;
    }

    if (round !== prevRound.current) {
      prevRound.current = round;
      lastTickSecond.current = null;
    }

    if (submitted && !prevSubmitted.current) {
      playCue("submit");
      buzz(15);
    }
    prevSubmitted.current = submitted;
  }, [snapshot]);

  useEffect(() => {
    if (snapshot.room.status !== "STARTING" || remaining === null) return;
    const second = Math.ceil(remaining / 1000);
    if (second <= 0) {
      if (lastTickSecond.current !== 0) {
        playCue("go");
        buzz(30);
      }
      lastTickSecond.current = 0;
      return;
    }
    if (lastTickSecond.current !== second) {
      playCue("tick");
      lastTickSecond.current = second;
    }
  }, [snapshot.room.status, remaining]);
}