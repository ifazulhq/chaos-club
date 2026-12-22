import { z } from "zod";

import { AVATAR_IDS } from "@/config/avatars";
import { avatarIdSchema, gameSlugSchema } from "@/lib/rooms/types";

export const crewNameSchema = z
  .string()
  .trim()
  .min(3, "Crew names need at least 3 characters.")
  .max(24, "Keep crew names to 24 characters or fewer.");

export const crewEmblemSchema = z.enum(AVATAR_IDS, {
  message: "Pick one of the available emblems.",
});

export const crewCodeSchema = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9]{6}$/, "Crew codes are 6 letters or numbers.")
  .transform((value) => value.toUpperCase());

export const optionalCrewCodeSchema = z
  .string()
  .trim()
  .optional()
  .refine((value) => !value || /^[a-zA-Z0-9]{6}$/.test(value), {
    message: "Crew codes are 6 letters or numbers.",
  });

export const createCrewSchema = z.object({
  name: crewNameSchema,
  emblem: crewEmblemSchema,
});

export const joinCrewSchema = z.object({ code: crewCodeSchema });

export const crewTagSchema = z.object({
  crewCode: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9]{6}$/, "Crew codes are 6 letters or numbers.")
    .transform((value) => value.toUpperCase())
    .nullable(),
});

export const crewRefSchema = z.object({
  code: z.string(),
  name: z.string(),
  emblem: crewEmblemSchema,
});

export const crewRecordSchema = crewRefSchema.extend({ id: z.uuid() });

export const createCrewResultSchema = z.object({ crew: crewRecordSchema });

export const joinCrewResultSchema = z.object({
  crew: crewRecordSchema,
  rejoined: z.boolean(),
});

export const leaveCrewResultSchema = z.object({ left: z.boolean() });

export const disbandCrewResultSchema = z.object({ disbanded: z.boolean() });

export const crewMemberSchema = z.object({
  guestId: z.uuid(),
  nickname: z.string(),
  avatar: avatarIdSchema,
  role: z.enum(["owner", "member"]),
  joinedAt: z.string(),
  online: z.boolean(),
  points: z.number(),
  wins: z.number(),
  matches: z.number(),
  roundWins: z.number(),
});

export const crewMatchSchema = z.object({
  code: z.string(),
  gameSlug: gameSlugSchema,
  finishedAt: z.string(),
  playerCount: z.number(),
  winnerNickname: z.string().nullable(),
});

export const crewDetailSchema = z.object({
  crew: crewRecordSchema.extend({
    ownerGuestId: z.uuid(),
    createdAt: z.string(),
  }),
  isMember: z.boolean(),
  isOwner: z.boolean(),
  members: z.array(crewMemberSchema),
  totals: z.object({
    members: z.number(),
    points: z.number(),
    wins: z.number(),
    matches: z.number(),
  }),
  matches: z.array(crewMatchSchema),
});

export const leaderboardRowSchema = z.object({
  guestId: z.uuid(),
  nickname: z.string(),
  avatar: avatarIdSchema,
  points: z.number(),
  wins: z.number(),
  matches: z.number(),
  roundWins: z.number(),
  avgResponseMs: z.number(),
  favouriteGame: gameSlugSchema.nullable(),
  lastPlayedAt: z.string().nullable(),
});

export const leaderboardSchema = z.object({
  scope: z.enum(["global", "crew"]),
  crew: crewRefSchema.nullable(),
  rows: z.array(leaderboardRowSchema),
});

export type CrewRef = z.infer<typeof crewRefSchema>;
export type CrewRecord = z.infer<typeof crewRecordSchema>;
export type CrewMember = z.infer<typeof crewMemberSchema>;
export type CrewMatch = z.infer<typeof crewMatchSchema>;
export type CrewDetail = z.infer<typeof crewDetailSchema>;
export type LeaderboardRow = z.infer<typeof leaderboardRowSchema>;
export type Leaderboard = z.infer<typeof leaderboardSchema>;
export type CreateCrewInput = z.infer<typeof createCrewSchema>;
export type JoinCrewInput = z.infer<typeof joinCrewSchema>;
export type CrewEmblem = z.infer<typeof crewEmblemSchema>;
