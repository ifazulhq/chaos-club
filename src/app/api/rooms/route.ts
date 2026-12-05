import { NextResponse } from "next/server";

import { readGuest, roomsBackendConfigured } from "@/lib/guest";
import { readJson, validationResponse } from "@/lib/http";
import { roomSetupSchema } from "@/lib/validation";

const headers = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const guest = await readGuest();
  if (!guest) {
    return NextResponse.json(
      { code: "NO_GUEST", error: "Set a nickname before creating a room." },
      { status: 401, headers },
    );
  }

  const body = await readJson(request);
  if (body === null) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400, headers });
  }

  const parsed = roomSetupSchema.safeParse(body);
  if (!parsed.success) {
    return validationResponse(parsed.error);
  }

  if (!roomsBackendConfigured()) {
    return NextResponse.json(
      {
        code: "ROOMS_NOT_CONFIGURED",
        error: "Rooms aren't live yet. The game server isn't connected.",
      },
      { status: 503, headers },
    );
  }

  return NextResponse.json(
    {
      code: "ROOMS_NOT_AVAILABLE",
      error: "Room creation isn't available in this build yet.",
    },
    { status: 501, headers },
  );
}
