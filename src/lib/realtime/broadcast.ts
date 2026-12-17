import "server-only";

import { serverEnv } from "@/lib/env";

export type RoomSignal = {
  code: string;
  status: string;
  stateVersion: number;
  deadlineAt: string | null;
  currentRound: number;
};

/**
 * Public room-scoped signal only. It carries no answers, scores or identities;
 * clients respond by fetching the authoritative snapshot.
 */
export async function broadcastRoomUpdate(signal: RoomSignal): Promise<boolean> {
  return broadcastRoomEvent(signal.code, "room:update", {
    status: signal.status,
    stateVersion: signal.stateVersion,
    deadlineAt: signal.deadlineAt,
    currentRound: signal.currentRound,
  });
}

/**
 * Fire-and-forget server broadcast on a public room channel. Carries only
 * non-sensitive routing data; clients react by fetching authoritative state.
 */
export async function broadcastRoomEvent(
  code: string,
  event: string,
  payload: Record<string, unknown>,
): Promise<boolean> {
  try {
    const env = serverEnv();
    const endpoint = new URL("/realtime/v1/api/broadcast", env.NEXT_PUBLIC_SUPABASE_URL);

    const response = await fetch(endpoint, {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(2000),
      headers: {
        "Content-Type": "application/json",
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      },
      body: JSON.stringify({
        messages: [
          {
            topic: `room:${code}`,
            event,
            private: false,
            payload,
          },
        ],
      }),
    });

    return response.ok;
  } catch {
    return false;
  }
}
