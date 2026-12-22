import { disbandCrew, getCrew, normalizeCrewCode } from "@/lib/crews/service";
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
      { key: `crew:disband:guest:${guest.id}`, limit: 10, windowSeconds: 300 },
    ]);

    const detail = await getCrew(code, guest.id);
    await disbandCrew(guest.id, detail.crew.id);
    return roomJson({ disbanded: true });
  } catch (error) {
    return roomErrorResponse(error);
  }
}
