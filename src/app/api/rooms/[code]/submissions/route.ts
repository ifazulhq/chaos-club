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
import { signalFromResult, submitAnswer, tickRoom } from "@/lib/rooms/service";
import { submissionSchemaFor } from "@/lib/validation";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    assertSameOrigin(request);
    const guest = await requireGuest();
    const { gate } = await getRoomContext(params, guest.id);

    await enforceRateLimit([
      { key: `room:submit:${gate.id}:${guest.id}`, limit: 30, windowSeconds: 60 },
    ]);

    const body = await readJson(request);
    if (body === null) {
      throw new RoomApiError(400, "INVALID_BODY", "Send a JSON body.");
    }

    const parsed = submissionSchemaFor(gate.gameSlug).safeParse(body);
    if (!parsed.success) return validationResponse(parsed.error);

    const result = await submitAnswer(
      gate.id,
      guest.id,
      parsed.data as Record<string, unknown>,
    );

    const tick = await tickRoom(gate.id);
    if (tick.changed) {
      void broadcastRoomUpdate(signalFromResult(tick));
    }

    return roomJson({ duplicate: result.duplicate, changed: tick.changed });
  } catch (error) {
    return roomErrorResponse(error);
  }
}
