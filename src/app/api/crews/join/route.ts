import { NextResponse } from "next/server";

import { joinCrew } from "@/lib/crews/service";
import { joinCrewSchema } from "@/lib/crews/types";
import { readJson, validationResponse } from "@/lib/http";
import {
  assertSameOrigin,
  clientIp,
  enforceRateLimit,
  requireGuest,
  roomErrorResponse,
  roomJson,
} from "@/lib/rooms/api";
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

    const parsed = joinCrewSchema.safeParse(body);
    if (!parsed.success) return validationResponse(parsed.error);

    const ip = clientIp(request);
    await enforceRateLimit([
      { key: `crew:join:guest:${guest.id}`, limit: 10, windowSeconds: 60 },
      { key: `crew:join:ip:${ip}`, limit: 20, windowSeconds: 60 },
    ]);

    await syncGuest(guest);
    const result = await joinCrew(guest.id, parsed.data.code);

    return roomJson({
      crew: {
        code: result.crew.code,
        name: result.crew.name,
        emblem: result.crew.emblem,
      },
      rejoined: result.rejoined,
    });
  } catch (error) {
    return roomErrorResponse(error);
  }
}
