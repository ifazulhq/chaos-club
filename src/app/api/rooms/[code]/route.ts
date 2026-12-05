import {
  enforceRateLimit,
  requireGuest,
  roomErrorResponse,
  roomJson,
} from "@/lib/rooms/api";
import { getRoomContext } from "@/lib/rooms/context";
import { getRoomSnapshot } from "@/lib/rooms/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    const guest = await requireGuest();
    const { gate } = await getRoomContext(params, guest.id);

    await enforceRateLimit([
      { key: `room:get:${gate.id}:${guest.id}`, limit: 120, windowSeconds: 60 },
    ]);

    const snapshot = await getRoomSnapshot(gate.id, guest.id);
    return roomJson(snapshot);
  } catch (error) {
    return roomErrorResponse(error);
  }
}
