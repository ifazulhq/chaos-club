import { NextResponse } from "next/server";

import { getAccountState } from "@/lib/accounts/service";
import { createCrew } from "@/lib/crews/service";
import { createCrewSchema } from "@/lib/crews/types";
import { readJson, validationResponse } from "@/lib/http";
import {
  assertSameOrigin,
  clientIp,
  enforceRateLimit,
  requireGuest,
  roomErrorResponse,
  roomJson,
} from "@/lib/rooms/api";
import { RoomApiError } from "@/lib/rooms/errors";
import { syncGuest } from "@/lib/rooms/service";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const guest = await requireGuest();

    const body = await readJson(request);
    if (body === null) {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const parsed = createCrewSchema.safeParse(body);
    if (!parsed.success) return validationResponse(parsed.error);

    const ip = clientIp(request);
    await enforceRateLimit([
      { key: `crew:create:guest:${guest.id}`, limit: 3, windowSeconds: 300 },
      { key: `crew:create:ip:${ip}`, limit: 10, windowSeconds: 300 },
    ]);

    await syncGuest(guest);
    const account = await getAccountState(guest.id);
    if (!account.claimed) {
      throw new RoomApiError(
        403,
        "ACCOUNT_REQUIRED",
        "Save a recovery key before doing that.",
      );
    }

    const crew = await createCrew({
      guestId: guest.id,
      name: parsed.data.name,
      emblem: parsed.data.emblem,
    });
    return roomJson({ crew }, 201);
  } catch (error) {
    return roomErrorResponse(error);
  }
}
