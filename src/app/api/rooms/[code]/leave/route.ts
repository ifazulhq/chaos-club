import { broadcastRoomUpdate } from "@/lib/realtime/broadcast";
import {
  assertSameOrigin,
  enforceRateLimit,
  requireGuest,
  roomErrorResponse,
  roomJson,
} from "@/lib/rooms/api";
import { getRoomContext } from "@/lib/rooms/context";
import { leaveRoom, signalFromResult } from "@/lib/rooms/service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    assertSameOrigin(request);
    const guest = await requireGuest();
    const { gate } = await getRoomContext(params, guest.id, { requireMember: false });

    await enforceRateLimit([
      { key: `room:leave:${gate.id}:${guest.id}`, limit: 10, windowSeconds: 60 },
    ]);

    const result = await leaveRoom(gate.id, guest.id);
    if (result.changed) {
      void broadcastRoomUpdate(signalFromResult(result));
    }

    return roomJson({ changed: result.changed });
  } catch (error) {
    return roomErrorResponse(error);
  }
}
