import { broadcastRoomUpdate } from "@/lib/realtime/broadcast";
import {
  assertSameOrigin,
  enforceRateLimit,
  requireGuest,
  roomErrorResponse,
  roomJson,
} from "@/lib/rooms/api";
import { getRoomContext } from "@/lib/rooms/context";
import { signalFromResult, tickRoom } from "@/lib/rooms/service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    assertSameOrigin(request);
    const guest = await requireGuest();
    const { gate } = await getRoomContext(params, guest.id);

    await enforceRateLimit([
      { key: `room:tick:${gate.id}:${guest.id}`, limit: 60, windowSeconds: 60 },
    ]);

    const result = await tickRoom(gate.id);
    if (result.changed) {
      void broadcastRoomUpdate(signalFromResult(result));
    }

    return roomJson({
      changed: result.changed,
      stateVersion: result.room.state_version,
    });
  } catch (error) {
    return roomErrorResponse(error);
  }
}
