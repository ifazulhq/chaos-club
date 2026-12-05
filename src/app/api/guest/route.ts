import { NextResponse } from "next/server";

import {
  GUEST_COOKIE,
  buildGuest,
  encodeGuest,
  guestCookieOptions,
  readGuest,
} from "@/lib/guest";
import { readJson, validationResponse } from "@/lib/http";
import { profileSchema } from "@/lib/validation";

const headers = { "Cache-Control": "no-store" };

export async function GET() {
  const guest = await readGuest();
  return NextResponse.json({ guest }, { headers });
}

export async function POST(request: Request) {
  const body = await readJson(request);
  if (body === null) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400, headers });
  }

  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return validationResponse(parsed.error);
  }

  const existing = await readGuest();
  const guest = buildGuest(parsed.data, existing);
  const response = NextResponse.json({ guest }, { headers });
  response.cookies.set(GUEST_COOKIE, encodeGuest(guest), guestCookieOptions);
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ guest: null }, { headers });
  response.cookies.set(GUEST_COOKIE, "", { ...guestCookieOptions, maxAge: 0 });
  return response;
}
