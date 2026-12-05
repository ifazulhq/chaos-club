import {
  assertSameOrigin,
  enforceRateLimit,
  requireGuest,
  roomErrorResponse,
  roomJson,
} from "@/lib/rooms/api";
import { getRoomContext } from "@/lib/rooms/context";
import { heartbeat } from "@/lib/rooms/service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    assertSameOrigin(request);
    const guest = await requireGuest();
    const { gate } = await getRoomContext(params, guest.id);

    await enforceRateLimit([
      { key: `room:heartbeat:${gate.id}:${guest.id}`, limit: 30, windowSeconds: 60 },
    ]);

    await heartbeat(gate.id, guest.id);
    return roomJson({ ok: true });
  } catch (error) {
    return roomErrorResponse(error);
  }
}
