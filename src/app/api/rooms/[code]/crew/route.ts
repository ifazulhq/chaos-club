import { NextResponse } from "next/server";

import { getCrew } from "@/lib/crews/service";
import { crewTagSchema } from "@/lib/crews/types";
import { readJson, validationResponse } from "@/lib/http";
import { broadcastRoomUpdate } from "@/lib/realtime/broadcast";
import {
  assertSameOrigin,
  enforceRateLimit,
  requireGuest,
  roomErrorResponse,
  roomJson,
} from "@/lib/rooms/api";
import { getRoomContext } from "@/lib/rooms/context";
import { RoomApiError } from "@/lib/rooms/errors";
import { signalFromResult, tagRoomCrew } from "@/lib/rooms/service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    assertSameOrigin(request);
    const guest = await requireGuest();
    const { gate } = await getRoomContext(params, guest.id);

    const body = await readJson(request);
    if (body === null) {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const parsed = crewTagSchema.safeParse(body);
    if (!parsed.success) return validationResponse(parsed.error);

    await enforceRateLimit([
      { key: `room:crew:${gate.id}:${guest.id}`, limit: 20, windowSeconds: 60 },
    ]);

    let crew: { code: string; name: string; emblem: string } | null = null;
    let crewId: string | null = null;
    if (parsed.data.crewCode) {
      const detail = await getCrew(parsed.data.crewCode, guest.id);
      if (!detail.isMember) {
        throw new RoomApiError(403, "NOT_MEMBER", "You're not part of that room or crew.");
      }
      crew = detail.crew;
      crewId = detail.crew.id;
    }

    const tagged = await tagRoomCrew(gate.id, guest.id, crewId);
    void broadcastRoomUpdate(signalFromResult(tagged));

    return roomJson({
      crew: crew ? { code: crew.code, name: crew.name, emblem: crew.emblem } : null,
    });
  } catch (error) {
    return roomErrorResponse(error);
  }
}
