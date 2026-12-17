"use client";

import { Flame, Heart, Laugh, PartyPopper, Skull } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import type { Emote } from "@/hooks/useEmotes";
import { motionTokens } from "@/lib/motion";

export const EMOTES = [
  { id: "fire", label: "Fire", Icon: Flame },
  { id: "lol", label: "Laugh", Icon: Laugh },
  { id: "love", label: "Love", Icon: Heart },
  { id: "dead", label: "Skull", Icon: Skull },
  { id: "party", label: "Party", Icon: PartyPopper },
] as const;

export type EmoteId = (typeof EMOTES)[number]["id"];

function iconFor(id: string) {
  return EMOTES.find((emote) => emote.id === id)?.Icon ?? Flame;
}

export function EmoteBar({ onSend, ready }: { onSend: (id: EmoteId) => void; ready: boolean }) {
  return (
    <div className="play-emote-bar" role="group" aria-label="Send a reaction">
      {EMOTES.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          className="play-emote-btn"
          aria-label={`React: ${label}`}
          title={label}
          disabled={!ready}
          onClick={() => onSend(id)}
        >
          <Icon aria-hidden="true" className="size-4" strokeWidth={1.9} />
        </button>
      ))}
    </div>
  );
}

export function EmoteLayer({ emotes }: { emotes: Emote[] }) {
  return (
    <div className="play-emote-layer" aria-hidden="true">
      <AnimatePresence>
        {emotes.map((emote) => {
          const Icon = iconFor(emote.emote);
          return (
            <motion.span
              key={emote.id}
              className="play-emote-float"
              style={{ left: `${emote.x}%` }}
              initial={{ opacity: 0, y: 24, scale: 0.6 }}
              animate={{ opacity: 1, y: -120, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: motionTokens.cinematic, ease: motionTokens.ease }}
            >
              <Icon className="size-5" strokeWidth={2} />
              <span className="play-emote-name">{emote.nickname}</span>
            </motion.span>
          );
        })}
      </AnimatePresence>
    </div>
  );
}