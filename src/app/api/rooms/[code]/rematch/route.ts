import { broadcastRoomEvent } from "@/lib/realtime/broadcast";
import {
  assertSameOrigin,
  enforceRateLimit,
  requireGuest,
  roomErrorResponse,
  roomJson,
} from "@/lib/rooms/api";
import { getRoomContext } from "@/lib/rooms/context";
import { rematchRoom } from "@/lib/rooms/service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    assertSameOrigin(request);
    const guest = await requireGuest();
    const { code, gate } = await getRoomContext(params, guest.id);

    await enforceRateLimit([
      { key: `room:rematch:${gate.id}:${guest.id}`, limit: 5, windowSeconds: 60 },
    ]);

    const result = await rematchRoom(gate.id, guest.id);
    void broadcastRoomEvent(code, "room:rematch", { code: result.code });

    return roomJson({ roomCode: result.code });
  } catch (error) {
    return roomErrorResponse(error);
  }
}