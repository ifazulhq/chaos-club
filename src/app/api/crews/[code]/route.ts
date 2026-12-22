import { getCrew, normalizeCrewCode } from "@/lib/crews/service";
import { readGuest } from "@/lib/guest";
import { clientIp, enforceRateLimit, roomErrorResponse, roomJson } from "@/lib/rooms/api";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    const code = normalizeCrewCode((await params).code);
    const guest = await readGuest();

    await enforceRateLimit([
      { key: `crew:get:ip:${clientIp(request)}`, limit: 120, windowSeconds: 60 },
      ...(guest ? [{ key: `crew:get:guest:${guest.id}`, limit: 120, windowSeconds: 60 }] : []),
    ]);

    const detail = await getCrew(code, guest?.id ?? null);
    return roomJson(detail);
  } catch (error) {
    return roomErrorResponse(error);
  }
}
