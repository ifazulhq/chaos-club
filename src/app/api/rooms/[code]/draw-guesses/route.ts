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
import { signalFromResult, submitDrawGuess, tickRoom } from "@/lib/rooms/service";
import { drawGuessSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    assertSameOrigin(request);
    const guest = await requireGuest();
    const { gate } = await getRoomContext(params, guest.id);

    await enforceRateLimit([
      { key: `room:drawguess:${gate.id}:${guest.id}`, limit: 20, windowSeconds: 10 },
    ]);

    if (gate.gameSlug !== "draw-and-guess") {
      throw new RoomApiError(409, "WRONG_GAME", "This room isn't playing Draw and Guess.");
    }

    const body = await readJson(request);
    if (body === null) {
      throw new RoomApiError(400, "INVALID_BODY", "Send a JSON body.");
    }

    const parsed = drawGuessSchema.safeParse(body);
    if (!parsed.success) return validationResponse(parsed.error);

    const result = await submitDrawGuess({
      roomId: gate.id,
      guestId: guest.id,
      guess: parsed.data.guess,
    });

    if (result.duplicate) {
      return roomJson({ duplicate: true, correct: result.guess.correct, changed: false });
    }

    const tick = await tickRoom(gate.id);
    void broadcastRoomUpdate(signalFromResult(tick));

    return roomJson({ duplicate: false, correct: result.guess.correct, changed: tick.changed });
  } catch (error) {
    return roomErrorResponse(error);
  }
}
