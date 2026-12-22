import { analyticsContextFromRequest, recordEvent } from "@/lib/analytics/service";
import { broadcastRoomUpdate } from "@/lib/realtime/broadcast";
import {
  assertSameOrigin,
  enforceRateLimit,
  requireGuest,
  roomErrorResponse,
  roomJson,
} from "@/lib/rooms/api";
import { getRoomContext } from "@/lib/rooms/context";
import { signalFromResult, startRoom } from "@/lib/rooms/service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    assertSameOrigin(request);
    const guest = await requireGuest();
    const { gate } = await getRoomContext(params, guest.id);

    await enforceRateLimit([
      { key: `room:start:${gate.id}:${guest.id}`, limit: 10, windowSeconds: 60 },
    ]);

    const result = await startRoom(gate.id, guest.id);
    if (result.changed) {
      void broadcastRoomUpdate(signalFromResult(result));
      await recordEvent({
        name: "room_started",
        gameSlug: gate.gameSlug,
        roomCode: gate.code,
        ...analyticsContextFromRequest(request),
      });
    }

    return roomJson({ changed: result.changed });
  } catch (error) {
    return roomErrorResponse(error);
  }
}
