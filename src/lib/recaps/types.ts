import { z } from "zod";

import { avatarIdSchema, gameSlugSchema } from "@/lib/rooms/types";

export const recapCrewSchema = z.object({
  code: z.string(),
  name: z.string(),
  emblem: avatarIdSchema,
});

export const recapStandingSchema = z.object({
  nickname: z.string(),
  avatar: avatarIdSchema,
  score: z.number(),
  roundWins: z.number(),
  isHost: z.boolean(),
  place: z.number(),
});

export const recapHighlightSchema = z.object({
  nickname: z.string(),
  points: z.number(),
  roundNumber: z.number(),
});

export const matchRecapSchema = z.object({
  code: z.string(),
  gameSlug: gameSlugSchema,
  totalRounds: z.number(),
  roundsPlayed: z.number(),
  startedAt: z.string().nullable(),
  finishedAt: z.string().nullable(),
  durationMs: z.number().nullable(),
  crew: recapCrewSchema.nullable(),
  standings: z.array(recapStandingSchema),
  winner: recapStandingSchema.nullable(),
  highlight: recapHighlightSchema.nullable(),
});

export type RecapCrew = z.infer<typeof recapCrewSchema>;
export type RecapStanding = z.infer<typeof recapStandingSchema>;
export type RecapHighlight = z.infer<typeof recapHighlightSchema>;
export type MatchRecap = z.infer<typeof matchRecapSchema>;
