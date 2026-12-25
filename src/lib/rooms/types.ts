import { z } from "zod";

import { AVATAR_IDS } from "@/config/avatars";
// From games/types (leaf module), not the registry: the registry imports game
// components, which import this file — going through the registry is a cycle
// that evaluates game objects before they exist in bundled builds.
import { GAME_SLUGS } from "@/games/types";

export const roomStatusSchema = z.enum([
  "WAITING",
  "STARTING",
  "IN_PROGRESS",
  "ROUND_SUBMISSION",
  "ROUND_REVEAL",
  "ROUND_SCORING",
  "FINISHED",
  "CANCELLED",
]);

export const gameSlugSchema = z.enum(GAME_SLUGS);

export const playerStatusSchema = z.enum(["ACTIVE", "LEFT", "KICKED"]);

export const avatarIdSchema = z.enum(AVATAR_IDS);

export const roomPlayerSchema = z.object({
  guestId: z.uuid(),
  nickname: z.string(),
  avatar: avatarIdSchema,
  score: z.number(),
  roundWins: z.number(),
  isHost: z.boolean(),
  online: z.boolean(),
  joinedAt: z.string(),
});

export const roomCrewSchema = z.object({
  code: z.string(),
  name: z.string(),
  emblem: avatarIdSchema,
});

export const roomSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  gameSlug: gameSlugSchema,
  crewId: z.uuid().nullable(),
  crew: roomCrewSchema.nullable(),
  status: roomStatusSchema,
  hostGuestId: z.uuid(),
  minPlayers: z.number(),
  maxPlayers: z.number(),
  totalRounds: z.number(),
  currentRound: z.number(),
  stateVersion: z.number(),
  deadlineAt: z.string().nullable(),
  idleExpiresAt: z.string(),
  createdAt: z.string(),
  startedAt: z.string().nullable(),
  finishedAt: z.string().nullable(),
  cancelledAt: z.string().nullable(),
  serverTime: z.string(),
});

export const roomRoundSchema = z.object({
  number: z.number(),
  publicPayload: z.record(z.string(), z.unknown()),
  openedAt: z.string(),
  submissionDeadlineAt: z.string(),
  revealDeadlineAt: z.string().nullable(),
  engine: z.string(),
  sourceSlug: z.string(),
  drawerGuestId: z.uuid().nullable(),
});

export const drawStrokeSchema = z.object({
  c: z.number().int().min(0).max(7),
  w: z.number(),
  p: z.array(z.tuple([z.number(), z.number()])),
});

export const roomTextGuessSchema = z.object({
  guesserGuestId: z.uuid(),
  text: z.string(),
  correct: z.boolean(),
  createdAt: z.string(),
});

export const roomSubmissionSchema = z.object({
  payload: z.record(z.string(), z.unknown()),
  submittedAt: z.string(),
  responseMs: z.number(),
});

export const roomOptionSchema = z.object({
  id: z.uuid(),
  text: z.string(),
  authorGuestId: z.uuid().nullable(),
});

export const roomGuessSchema = z.object({
  optionId: z.uuid(),
  authorGuestId: z.uuid(),
  correct: z.boolean().nullable(),
});

export const roomScoreSchema = z.object({
  guestId: z.uuid(),
  points: z.number(),
  won: z.boolean(),
});

export const roomRulesSchema = z.object({
  submissionSeconds: z.number(),
  revealSeconds: z.number(),
  scoringSeconds: z.number(),
  prepSeconds: z.number(),
  countdownSeconds: z.number(),
});

export const roomSnapshotSchema = z.object({
  room: roomSchema,
  you: z.object({
    guestId: z.uuid(),
    isHost: z.boolean(),
    status: playerStatusSchema,
  }),
  players: z.array(roomPlayerSchema),
  round: roomRoundSchema.nullable(),
  submission: roomSubmissionSchema.nullable(),
  options: z.array(roomOptionSchema),
  guesses: z.array(roomGuessSchema),
  tally: z.record(z.string(), z.number()).nullable(),
  scores: z.array(roomScoreSchema),
  drawing: z.array(drawStrokeSchema).nullable(),
  textGuesses: z.array(roomTextGuessSchema),
  canStart: z.boolean(),
  rules: roomRulesSchema,
});

export const roomGateSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  status: roomStatusSchema,
  gameSlug: gameSlugSchema,
  minPlayers: z.number(),
  maxPlayers: z.number(),
  playerCount: z.number(),
  hostNickname: z.string(),
  isMember: z.boolean(),
  expired: z.boolean(),
});

export type RoomStatus = z.infer<typeof roomStatusSchema>;
export type { GameSlug } from "@/games/registry";
export type RoomPlayer = z.infer<typeof roomPlayerSchema>;
export type RoomSnapshot = z.infer<typeof roomSnapshotSchema>;
export type RoomGate = z.infer<typeof roomGateSchema>;
export type RoomRound = z.infer<typeof roomRoundSchema>;
export type RoomOption = z.infer<typeof roomOptionSchema>;
export type RoomGuess = z.infer<typeof roomGuessSchema>;
export type RoomScore = z.infer<typeof roomScoreSchema>;
export type DrawStroke = z.infer<typeof drawStrokeSchema>;
export type RoomTextGuess = z.infer<typeof roomTextGuessSchema>;
