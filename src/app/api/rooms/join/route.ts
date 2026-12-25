import { NextResponse } from "next/server";
import { z } from "zod";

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
import { RoomApiError } from "@/lib/rooms/errors";
import {
  getRoomGate,
  joinRoomForGuest,
  signalFromResult,
  syncGuest,
  tickRoom,
} from "@/lib/rooms/service";

const joinRequestSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9]{6}$/, "Room codes are 6 letters or numbers.")
    .transform((value) => value.toUpperCase()),
});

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

    const parsed = joinRequestSchema.safeParse(body);
    if (!parsed.success) {
      return validationResponse(parsed.error);
    }

    const ip = clientIp(request);
    await enforceRateLimit([
      { key: `room:join:guest:${guest.id}`, limit: 10, windowSeconds: 60 },
      { key: `room:join:ip:${ip}`, limit: 30, windowSeconds: 60 },
    ]);

    await syncGuest(guest);

    const gate = await getRoomGate(parsed.data.code, guest.id);
    if (!gate) {
      throw new RoomApiError(404, "ROOM_NOT_FOUND", "That room code doesn't exist.");
    }

    if (gate.expired && gate.status === "WAITING") {
      const tick = await tickRoom(gate.id);
      if (tick.changed) {
        void broadcastRoomUpdate(signalFromResult(tick));
      }
    }

    const joined = await joinRoomForGuest({
      guestId: guest.id,
      code: parsed.data.code,
    });

    void broadcastRoomUpdate(joined.signal);

    if (!joined.rejoined) {
      await recordEvent({
        name: "room_joined",
        gameSlug: gate.gameSlug,
        roomCode: joined.code,
        ...analyticsContextFromRequest(request),
      });
    }

    return roomJson({ roomCode: joined.code, rejoined: joined.rejoined });
  } catch (error) {
    return roomErrorResponse(error);
  }
}
