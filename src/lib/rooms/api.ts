import "server-only";

import { NextResponse } from "next/server";

import { readGuest } from "@/lib/guest";
import type { Guest } from "@/lib/guest-shared";
import { RoomApiError, roomErrorFrom } from "@/lib/rooms/errors";
import { consumeRateLimit } from "@/lib/rooms/service";

export const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export function roomJson(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: NO_STORE_HEADERS });
}

export async function requireGuest(): Promise<Guest> {
  const guest = await readGuest();
  if (!guest) {
    throw new RoomApiError(401, "NO_GUEST", "Set a nickname before using rooms.");
  }
  return guest;
}

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return;

  const host = request.headers.get("host");
  if (!host) {
    throw new RoomApiError(403, "FORBIDDEN_ORIGIN", "Request blocked.");
  }

  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new RoomApiError(403, "FORBIDDEN_ORIGIN", "Request blocked.");
  }

  if (originHost !== host) {
    throw new RoomApiError(403, "FORBIDDEN_ORIGIN", "Request blocked.");
  }
}

export function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function enforceRateLimit(
  rules: Array<{ key: string; limit: number; windowSeconds: number }>,
) {
  for (const rule of rules) {
    const allowed = await consumeRateLimit(rule.key, rule.limit, rule.windowSeconds);
    if (!allowed) {
      throw new RoomApiError(
        429,
        "RATE_LIMITED",
        "Too many requests. Give it a minute and try again.",
        { "Retry-After": "60" },
      );
    }
  }
}

export function normalizeCode(value: string) {
  const code = value.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) {
    throw new RoomApiError(422, "INVALID_CODE", "Room codes are exactly 6 letters or numbers.");
  }
  return code;
}

export function roomErrorResponse(error: unknown) {
  const mapped = roomErrorFrom(error);
  return NextResponse.json(
    { code: mapped.code, error: mapped.message },
    { status: mapped.status, headers: { ...NO_STORE_HEADERS, ...mapped.headers } },
  );
}
