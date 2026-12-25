import { z } from "zod";

import { AVATAR_IDS } from "@/config/avatars";
import { GAME_SLUGS, getGame, requireGame } from "@/games/registry";
import { optionalCrewCodeSchema } from "@/lib/crews/types";
import type { GameSlug } from "@/lib/rooms/types";

const nickname = z
  .string()
  .trim()
  .min(2, "Use at least 2 characters.")
  .max(16, "Keep it to 16 characters or fewer.");

const avatar = z.enum(AVATAR_IDS);

export const profileSchema = z.object({ nickname, avatar });

const gameSlug = z.enum(GAME_SLUGS);

const maxPlayers = z
  .number()
  .int()
  .min(2, "Rooms need at least 2 players.")
  .max(8, "Rooms cap out at 8 players.");

export const roomSetupSchema = z
  .object({ game: gameSlug, maxPlayers })
  .superRefine((value, ctx) => {
    const game = getGame(value.game);
    if (!game) return;
    if (value.maxPlayers < game.minPlayers || value.maxPlayers > game.maxPlayers) {
      ctx.addIssue({
        code: "custom",
        path: ["maxPlayers"],
        message: `${game.name} takes ${game.minPlayers}–${game.maxPlayers} players.`,
      });
    }
  });

export const createRoomRequestSchema = roomSetupSchema.and(
  z.object({ crewCode: optionalCrewCodeSchema }),
);

export const createRoomSchema = createRoomRequestSchema.and(profileSchema);

export const joinRoomSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9]{6}$/, "Room codes are 6 letters or numbers.")
    .transform((value) => value.toUpperCase()),
  nickname,
  avatar,
});

export const guessSchema = z.object({
  optionId: z.uuid(),
  authorGuestId: z.uuid(),
});

export const drawGuessSchema = z.object({
  guess: z
    .string()
    .trim()
    .min(1, "Type a guess first.")
    .max(40, "Keep guesses to 40 characters or fewer."),
});

export function submissionSchemaFor(game: GameSlug) {
  return requireGame(game).submissionSchema;
}

export type ProfileInput = z.infer<typeof profileSchema>;
export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type JoinRoomInput = z.infer<typeof joinRoomSchema>;
export type GuessInput = z.infer<typeof guessSchema>;
