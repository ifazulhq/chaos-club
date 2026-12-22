import "server-only";

import { z } from "zod";

import {
  createCrewResultSchema,
  crewDetailSchema,
  disbandCrewResultSchema,
  joinCrewResultSchema,
  leaderboardSchema,
  leaveCrewResultSchema,
  type CrewDetail,
  type CrewEmblem,
  type CrewRecord,
  type Leaderboard,
} from "@/lib/crews/types";
import { hasSupabaseServerEnv } from "@/lib/env";
import { RoomApiError, roomErrorFrom } from "@/lib/rooms/errors";
import { supabaseAdmin } from "@/lib/supabase/server";

// get_crew takes a uuid; the nil uuid behaves exactly like "no guest" (never a
// member, never the owner) while keeping the generated RPC types happy.
const NIL_GUEST_ID = "00000000-0000-0000-0000-000000000000";

function ensureBackend() {
  if (!hasSupabaseServerEnv()) {
    throw new RoomApiError(
      503,
      "ROOMS_NOT_CONFIGURED",
      "Rooms aren't live yet. The game server isn't connected.",
    );
  }
}

export function normalizeCrewCode(value: string) {
  const code = value.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) {
    throw new RoomApiError(422, "INVALID_CREW_CODE", "Crew codes are 6 letters or numbers.");
  }
  return code;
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

export async function createCrew(input: {
  guestId: string;
  name: string;
  emblem: CrewEmblem;
}): Promise<CrewRecord> {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("create_crew", {
    p_owner: input.guestId,
    p_name: input.name,
    p_emblem: input.emblem,
  });
  if (error) throw roomErrorFrom(error);
  return parse(createCrewResultSchema, data).crew;
}

export async function joinCrew(guestId: string, code: string) {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("join_crew", {
    p_guest: guestId,
    p_code: code,
  });
  if (error) throw roomErrorFrom(error);
  return parse(joinCrewResultSchema, data);
}

export async function getCrew(code: string, guestId: string | null): Promise<CrewDetail> {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("get_crew", {
    p_code: code,
    p_guest: guestId ?? NIL_GUEST_ID,
  });
  if (error) throw roomErrorFrom(error);
  return parse(crewDetailSchema, data);
}

export async function leaveCrew(guestId: string, crewId: string) {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("leave_crew", {
    p_guest: guestId,
    p_crew: crewId,
  });
  if (error) throw roomErrorFrom(error);
  return parse(leaveCrewResultSchema, data);
}

export async function disbandCrew(guestId: string, crewId: string) {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("disband_crew", {
    p_guest: guestId,
    p_crew: crewId,
  });
  if (error) throw roomErrorFrom(error);
  return parse(disbandCrewResultSchema, data);
}

export async function getLeaderboard(input: {
  scope: "global" | "crew";
  crewCode?: string | null;
  limit?: number;
}): Promise<Leaderboard> {
  ensureBackend();
  const { data, error } = await supabaseAdmin().rpc("get_leaderboard", {
    p_scope: input.scope,
    p_limit: input.limit ?? 50,
    ...(input.crewCode ? { p_crew_code: input.crewCode } : {}),
  });
  if (error) throw roomErrorFrom(error);
  return parse(leaderboardSchema, data);
}
