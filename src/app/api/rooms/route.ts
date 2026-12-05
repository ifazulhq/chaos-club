import { NextResponse } from "next/server";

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
import { createRoomForGuest, syncGuest } from "@/lib/rooms/service";
import { roomSetupSchema } from "@/lib/validation";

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

    const parsed = roomSetupSchema.safeParse(body);
    if (!parsed.success) {
      return validationResponse(parsed.error);
    }

    const ip = clientIp(request);
    await enforceRateLimit([
      { key: `room:create:guest:${guest.id}`, limit: 5, windowSeconds: 60 },
      { key: `room:create:ip:${ip}`, limit: 10, windowSeconds: 60 },
    ]);

    await syncGuest(guest);

    const room = await createRoomForGuest({
      hostId: guest.id,
      game: parsed.data.game,
      maxPlayers: parsed.data.maxPlayers,
    });

    void broadcastRoomUpdate(room.signal);

    return roomJson({ roomCode: room.code }, 201);
  } catch (error) {
    return roomErrorResponse(error);
  }
}
