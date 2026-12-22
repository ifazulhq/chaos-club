import "server-only";

import { z } from "zod";

import { recordMatchFinished } from "@/lib/analytics/service";
import type { Json } from "@/lib/database.types";
import type { Guest } from "@/lib/guest-shared";
import { hasSupabaseServerEnv } from "@/lib/env";
import { RoomApiError, roomErrorFrom } from "@/lib/rooms/errors";
import {
  roomGateSchema,
  roomSnapshotSchema,
  roomStatusSchema,
  roomSubmissionSchema,
  type GameSlug,
  type RoomGate,
  type RoomSnapshot,
  type RoomStatus,
} from "@/lib/rooms/types";
import { supabaseAdmin } from "@/lib/supabase/server";

const rpcRoomSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  status: roomStatusSchema,
  state_version: z.number(),
  deadline_at: z.string().nullable(),
  current_round: z.number(),
});

const roomResultSchema = z.object({ room: rpcRoomSchema });
const roomChangedResultSchema = z.object({
  changed: z.boolean().optional(),
  room: rpcRoomSchema,
});
const joinResultSchema = z.object({ room: rpcRoomSchema, rejoined: z.boolean() });
const submitAnswerResultSchema = z.object({
  submission: roomSubmissionSchema,
  duplicate: z.boolean(),
});
const submitGuessResultSchema = z.object({
  guess: z.object({
    optionId: z.uuid(),
    authorGuestId: z.uuid(),
    createdAt: z.string(),
  }),
  duplicate: z.boolean(),
});
const submitDrawGuessResultSchema = z.object({
  guess: z.object({
    text: z.string(),
    normalized: z.string(),
    correct: z.boolean(),
    responseMs: z.number(),
    createdAt: z.string(),
  }),
  duplicate: z.boolean(),
});

export type RoomSignal = {
  id: string;
  code: string;
  status: RoomStatus;
  stateVersion: number;
  deadlineAt: string | null;
  currentRound: number;
};

function ensureBackend() {
  if (!hasSupabaseServerEnv()) {
    throw new RoomApiError(
      503,
      "ROOMS_NOT_CONFIGURED",
      "Rooms aren't live yet. The game server isn't connected.",
    );
  }
}

function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    throw new RoomApiError(
      500,
      "INVALID_SERVER_RESPONSE",
      "The room server returned an unexpected response.",
    );
  }
  return parsed.data;
}

export function signalFromResult(result: z.infer<typeof roomResultSchema>): RoomSignal {
  return {
    id: result.room.id,
    code: result.room.code,
    status: result.room.status,
    stateVersion: result.room.state_version,
    deadlineAt: result.room.deadline_at,
    currentRound: result.room.current_round,
  };
}

export async function syncGuest(guest: Guest) {
  ensureBackend();
  const { error } = await supabaseAdmin().rpc("upsert_guest", {
    p_id: guest.id,
    p_nickname: guest.nickname,
    p_avatar: guest.avatar,
  });
  if (error) throw roomErrorFrom(error);
}

export async function createRoomForGuest(input: {
  hostId: string;
  game: GameSlug;
  maxPlayers: number;
}) {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("create_room", {
    p_host: input.hostId,
    p_game: input.game,
    p_max_players: input.maxPlayers,
  });
  if (error) throw roomErrorFrom(error);

  const result = parse(roomResultSchema, data);
  return {
    id: result.room.id,
    code: result.room.code,
    signal: signalFromResult(result),
  };
}

export async function joinRoomForGuest(input: { guestId: string; code: string }) {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("join_room", {
    p_guest: input.guestId,
    p_code: input.code,
  });
  if (error) throw roomErrorFrom(error);

  const result = parse(joinResultSchema, data);
  return {
    id: result.room.id,
    code: result.room.code,
    rejoined: result.rejoined,
    signal: signalFromResult(result),
  };
}

export async function startRoom(roomId: string, guestId: string) {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("start_room", {
    p_room: roomId,
    p_guest: guestId,
  });
  if (error) throw roomErrorFrom(error);
  return parse(roomChangedResultSchema, data);
}

export async function tickRoom(roomId: string) {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("tick_room", {
    p_room: roomId,
  });
  if (error) throw roomErrorFrom(error);
  const result = parse(roomChangedResultSchema, data);
  if (result.changed && result.room.status === "FINISHED") {
    await recordMatchFinished({ id: result.room.id, code: result.room.code });
  }
  return result;
}

export async function leaveRoom(roomId: string, guestId: string) {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("leave_room", {
    p_room: roomId,
    p_guest: guestId,
  });
  if (error) throw roomErrorFrom(error);
  return parse(roomChangedResultSchema, data);
}

export async function cancelRoom(roomId: string, guestId: string) {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("cancel_room", {
    p_room: roomId,
    p_guest: guestId,
  });
  if (error) throw roomErrorFrom(error);
  return parse(roomChangedResultSchema, data);
}

export async function tagRoomCrew(roomId: string, guestId: string, crewId: string | null) {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("tag_room_crew", {
    p_room: roomId,
    p_guest: guestId,
    // p_crew is nullable in SQL; the generated RPC types only describe `string`.
    p_crew: crewId as string,
  });
  if (error) throw roomErrorFrom(error);
  return parse(roomResultSchema, data);
}

export async function rematchRoom(roomId: string, guestId: string) {
  ensureBackend();
  const snapshot = await getRoomSnapshot(roomId, guestId);
  if (!snapshot.you.isHost) {
    throw new RoomApiError(403, "NOT_HOST", "Only the host can start a rematch.");
  }
  if (snapshot.room.status !== "FINISHED") {
    throw new RoomApiError(
      409,
      "ROOM_NOT_FINISHED",
      "A rematch is available once the match finishes.",
    );
  }

  const created = await createRoomForGuest({
    hostId: guestId,
    game: snapshot.room.gameSlug,
    maxPlayers: snapshot.room.maxPlayers,
  });

  let signal = created.signal;
  if (snapshot.room.crewId) {
    try {
      signal = signalFromResult(await tagRoomCrew(created.id, guestId, snapshot.room.crewId));
    } catch {
      // The crew may have been disbanded since the final whistle; the rematch still runs untagged.
    }
  }

  for (const player of snapshot.players) {
    if (player.guestId === guestId) continue;
    await joinRoomForGuest({ guestId: player.guestId, code: created.code });
  }

  return { code: created.code, signal };
}

export async function submitAnswer(
  roomId: string,
  guestId: string,
  payload: Record<string, unknown>,
) {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("submit_answer", {
    p_room: roomId,
    p_guest: guestId,
    p_payload: payload as unknown as Json,
  });
  if (error) throw roomErrorFrom(error);
  return parse(submitAnswerResultSchema, data);
}

export async function submitGuess(input: {
  roomId: string;
  guestId: string;
  optionId: string;
  authorId: string;
}) {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("submit_guess", {
    p_room: input.roomId,
    p_guest: input.guestId,
    p_option_id: input.optionId,
    p_author_id: input.authorId,
  });
  if (error) throw roomErrorFrom(error);
  return parse(submitGuessResultSchema, data);
}

export async function submitDrawGuess(input: {
  roomId: string;
  guestId: string;
  guess: string;
}) {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("submit_draw_guess", {
    p_room: input.roomId,
    p_guest: input.guestId,
    p_guess: input.guess,
  });
  if (error) throw roomErrorFrom(error);
  return parse(submitDrawGuessResultSchema, data);
}

export async function heartbeat(roomId: string, guestId: string) {
  ensureBackend();
  const { error } = await supabaseAdmin().rpc("heartbeat", {
    p_room: roomId,
    p_guest: guestId,
  });
  if (error) throw roomErrorFrom(error);
}

export async function consumeRateLimit(key: string, limit: number, windowSeconds: number) {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("consume_rate_limit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) throw roomErrorFrom(error);
  return Boolean(data);
}

export async function getRoomGate(code: string, guestId: string | null): Promise<RoomGate | null> {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("get_room_gate", {
    p_code: code,
    p_guest: guestId ?? "00000000-0000-0000-0000-000000000000",
  });
  if (error) throw roomErrorFrom(error);
  if (data === null) return null;

  const parsed = roomGateSchema.safeParse(data);
  if (!parsed.success) {
    throw new RoomApiError(
      500,
      "INVALID_SERVER_RESPONSE",
      "The room server returned an unexpected response.",
    );
  }
  return parsed.data;
}

export async function getRoomSnapshot(roomId: string, guestId: string): Promise<RoomSnapshot> {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("get_room_snapshot", {
    p_room: roomId,
    p_guest: guestId,
  });
  if (error) throw roomErrorFrom(error);

  const parsed = roomSnapshotSchema.safeParse(data);
  if (!parsed.success) {
    throw new RoomApiError(
      500,
      "INVALID_SERVER_RESPONSE",
      "The room server returned an unexpected response.",
    );
  }
  return parsed.data;
}

export async function getRoomSnapshotByCode(
  code: string,
  guestId: string,
): Promise<RoomSnapshot> {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("get_room_snapshot_by_code", {
    p_code: code,
    p_guest: guestId,
  });
  if (error) throw roomErrorFrom(error);

  const parsed = roomSnapshotSchema.safeParse(data);
  if (!parsed.success) {
    throw new RoomApiError(
      500,
      "INVALID_SERVER_RESPONSE",
      "The room server returned an unexpected response.",
    );
  }
  return parsed.data;
}
