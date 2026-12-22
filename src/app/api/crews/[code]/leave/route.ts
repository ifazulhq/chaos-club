import { getCrew, leaveCrew, normalizeCrewCode } from "@/lib/crews/service";
import {
  assertSameOrigin,
  enforceRateLimit,
  requireGuest,
  roomErrorResponse,
  roomJson,
} from "@/lib/rooms/api";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    assertSameOrigin(request);
    const guest = await requireGuest();
    const code = normalizeCrewCode((await params).code);

    await enforceRateLimit([
      { key: `crew:leave:guest:${guest.id}`, limit: 20, windowSeconds: 60 },
    ]);

    const detail = await getCrew(code, guest.id);
    await leaveCrew(guest.id, detail.crew.id);
    return roomJson({ left: true });
  } catch (error) {
    return roomErrorResponse(error);
  }
}
