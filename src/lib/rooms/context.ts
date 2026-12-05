import "server-only";

import { normalizeCode } from "@/lib/rooms/api";
import { RoomApiError } from "@/lib/rooms/errors";
import { getRoomGate } from "@/lib/rooms/service";
import type { RoomGate } from "@/lib/rooms/types";

export async function getRoomContext(
  params: Promise<{ code: string }>,
  guestId: string,
  options: { requireMember?: boolean } = {},
): Promise<{ code: string; gate: RoomGate }> {
  const code = normalizeCode((await params).code);
  const gate = await getRoomGate(code, guestId);

  if (!gate) {
    throw new RoomApiError(404, "ROOM_NOT_FOUND", "That room code doesn't exist.");
  }

  if (options.requireMember !== false && !gate.isMember) {
    throw new RoomApiError(403, "NOT_MEMBER", "You're not in this room.");
  }

  return { code, gate };
}
