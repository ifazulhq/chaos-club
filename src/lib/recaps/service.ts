import "server-only";

import { cache } from "react";
import { z } from "zod";

import type { MatchRecap } from "@/lib/recaps/types";
import { matchRecapSchema } from "@/lib/recaps/types";
import { hasSupabaseServerEnv } from "@/lib/env";
import { RoomApiError, roomErrorFrom } from "@/lib/rooms/errors";
import { supabaseAdmin } from "@/lib/supabase/server";

export function normalizeRecapCode(value: string) {
  const code = value.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) {
    throw new RoomApiError(422, "INVALID_CODE", "Room codes are exactly 6 letters or numbers.");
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

// Wrapped in React cache so generateMetadata, the page and the OG image share
// one RPC call per request.
export const getMatchRecap = cache(async (code: string): Promise<MatchRecap> => {
  if (!hasSupabaseServerEnv()) {
    throw new RoomApiError(
      503,
      "ROOMS_NOT_CONFIGURED",
      "Rooms aren't live yet. The game server isn't connected.",
    );
  }
  const normalized = normalizeRecapCode(code);
  const { data, error } = await supabaseAdmin().rpc("get_match_recap", {
    p_code: normalized,
  });
  if (error) throw roomErrorFrom(error);
  return parse(matchRecapSchema, data);
});
