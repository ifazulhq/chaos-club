import { readJson, validationResponse } from "@/lib/http";
import {
  assertSameOrigin,
  enforceRateLimit,
  requireGuest,
  roomErrorResponse,
  roomJson,
} from "@/lib/rooms/api";
import { getRoomContext } from "@/lib/rooms/context";
import { RoomApiError } from "@/lib/rooms/errors";
import { submitGuess } from "@/lib/rooms/service";
import { guessSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    assertSameOrigin(request);
    const guest = await requireGuest();
    const { gate } = await getRoomContext(params, guest.id);

    await enforceRateLimit([
      { key: `room:guess:${gate.id}:${guest.id}`, limit: 60, windowSeconds: 60 },
    ]);

    if (gate.gameSlug !== "guess-the-friend") {
      throw new RoomApiError(409, "WRONG_GAME", "This room isn't playing Guess the Friend.");
    }

    const body = await readJson(request);
    if (body === null) {
      throw new RoomApiError(400, "INVALID_BODY", "Send a JSON body.");
    }

    const parsed = guessSchema.safeParse(body);
    if (!parsed.success) return validationResponse(parsed.error);

    const result = await submitGuess({
      roomId: gate.id,
      guestId: guest.id,
      optionId: parsed.data.optionId,
      authorId: parsed.data.authorGuestId,
    });

    return roomJson({ duplicate: result.duplicate });
  } catch (error) {
    return roomErrorResponse(error);
  }
}
