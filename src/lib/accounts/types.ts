import { z } from "zod";

import { normalizeRecoveryKey } from "@/lib/accounts/key";
import { avatarIdSchema, gameSlugSchema } from "@/lib/rooms/types";

export const recoveryKeySchema = z
  .string()
  .trim()
  .refine(
    (value) => normalizeRecoveryKey(value) !== null,
    "Recovery keys are 16 letters or numbers.",
  );

export const recoverSchema = z.object({ recoveryKey: recoveryKeySchema });

export const accountStateSchema = z.object({
  claimed: z.boolean(),
  createdAt: z.string().nullable(),
  rotatedAt: z.string().nullable(),
});

export const claimResultSchema = z.object({
  guestId: z.uuid(),
  createdAt: z.string(),
});

export const rotateResultSchema = z.object({
  guestId: z.uuid(),
  rotatedAt: z.string(),
});

export const recoveredAccountSchema = z.object({
  guestId: z.uuid(),
  nickname: z.string(),
  avatar: avatarIdSchema,
  createdAt: z.string(),
});

export const guestStatsSchema = z.object({
  guestId: z.uuid(),
  nickname: z.string().nullable(),
  avatar: avatarIdSchema.nullable(),
  matches: z.number(),
  points: z.number(),
  wins: z.number(),
  roundWins: z.number(),
  answers: z.number(),
  avgResponseMs: z.number(),
  lastPlayedAt: z.string().nullable(),
  favouriteGame: gameSlugSchema.nullable(),
});

export const guestMatchSchema = z.object({
  code: z.string(),
  gameSlug: gameSlugSchema,
  finishedAt: z.string(),
  score: z.number(),
  roundWins: z.number(),
  place: z.number(),
  playerCount: z.number(),
  crewName: z.string().nullable(),
});

export const guestCrewSchema = z.object({
  code: z.string(),
  name: z.string(),
  emblem: avatarIdSchema,
  role: z.enum(["owner", "member"]),
  memberCount: z.number(),
});

export const guestHistorySchema = z.object({
  stats: guestStatsSchema,
  matches: z.array(guestMatchSchema),
  crews: z.array(guestCrewSchema),
});

export type AccountState = z.infer<typeof accountStateSchema>;
export type RecoveredAccount = z.infer<typeof recoveredAccountSchema>;
export type GuestStats = z.infer<typeof guestStatsSchema>;
export type GuestMatch = z.infer<typeof guestMatchSchema>;
export type GuestCrew = z.infer<typeof guestCrewSchema>;
export type GuestHistory = z.infer<typeof guestHistorySchema>;
export type RecoverInput = z.infer<typeof recoverSchema>;