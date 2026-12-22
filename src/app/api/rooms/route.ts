import { NextResponse } from "next/server";

import { analyticsContextFromRequest, recordEvent } from "@/lib/analytics/service";
import { readJson, validationResponse } from "@/lib/http";
import { broadcastRoomUpdate } from "@/lib/realtime/broadcast";
import {
  assertSameOrigin,
  clientIp,
  enforceRateLimit,
  requireGuest,
  roomErrorResponse,
  roomJson,
} from "@/lib/rooms/api";
import { createRoomForGuest, syncGuest, cancelRoom, signalFromResult, tagRoomCrew } from "@/lib/rooms/service";
import { getCrew, normalizeCrewCode } from "@/lib/crews/service";
import { roomErrorFrom, RoomApiError } from "@/lib/rooms/errors";
import { createRoomRequestSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const guest = await requireGuest();

    const body = await readJson(request);
    if (body === null) {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const parsed = createRoomRequestSchema.safeParse(body);
    if (!parsed.success) {
      return validationResponse(parsed.error);
    }

    const ip = clientIp(request);
    await enforceRateLimit([
      { key: `room:create:guest:${guest.id}`, limit: 5, windowSeconds: 60 },
      { key: `room:create:ip:${ip}`, limit: 10, windowSeconds: 60 },
    ]);

    await syncGuest(guest);

    let crewId: string | null = null;
    if (parsed.data.crewCode) {
      const detail = await getCrew(normalizeCrewCode(parsed.data.crewCode), guest.id);
      if (!detail.isMember) {
        throw new RoomApiError(403, "NOT_MEMBER", "You're not part of that room or crew.");
      }
      crewId = detail.crew.id;
    }

    const room = await createRoomForGuest({
      hostId: guest.id,
      game: parsed.data.game,
      maxPlayers: parsed.data.maxPlayers,
    });

    let signal = room.signal;
    if (crewId) {
      try {
        signal = signalFromResult(await tagRoomCrew(room.id, guest.id, crewId));
      } catch (error) {
        // Don't leave an untagged lobby behind when the tag request fails.
        await cancelRoom(room.id, guest.id).catch(() => undefined);
        throw roomErrorFrom(error);
      }
    }

    void broadcastRoomUpdate(signal);

    await recordEvent({
      name: "room_created",
      gameSlug: parsed.data.game,
      roomCode: room.code,
      metadata: crewId ? { crew: true } : undefined,
      ...analyticsContextFromRequest(request),
    });

    return roomJson({ roomCode: room.code }, 201);
  } catch (error) {
    return roomErrorResponse(error);
  }
}
