import { NextResponse } from "next/server";
import { z } from "zod";

import { readGuest, roomsBackendConfigured } from "@/lib/guest";
import { readJson, validationResponse } from "@/lib/http";

const headers = { "Cache-Control": "no-store" };

const joinRequestSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9]{6}$/, "Room codes are 6 letters or numbers.")
    .transform((value) => value.toUpperCase()),
});

export async function POST(request: Request) {
  const guest = await readGuest();
  if (!guest) {
    return NextResponse.json(
      { code: "NO_GUEST", error: "Set a nickname before joining a room." },
      { status: 401, headers },
    );
  }

  const body = await readJson(request);
  if (body === null) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400, headers });
  }

  const parsed = joinRequestSchema.safeParse(body);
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
      error: "Joining rooms isn't available in this build yet.",
    },
    { status: 501, headers },
  );
}
