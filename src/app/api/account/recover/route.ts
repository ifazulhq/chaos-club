import { NextResponse } from "next/server";

import { findAccountByKey } from "@/lib/accounts/service";
import { recoverSchema } from "@/lib/accounts/types";
import { GUEST_COOKIE, encodeGuest, guestCookieOptions } from "@/lib/guest";
import type { Guest } from "@/lib/guest-shared";
import { readJson, validationResponse } from "@/lib/http";
import {
  assertSameOrigin,
  clientIp,
  enforceRateLimit,
  roomErrorResponse,
  roomJson,
} from "@/lib/rooms/api";
import { RoomApiError } from "@/lib/rooms/errors";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const ip = clientIp(request);
    await enforceRateLimit([
      { key: `account:recover:ip:${ip}`, limit: 10, windowSeconds: 300 },
      { key: `account:recover:hour:${ip}`, limit: 30, windowSeconds: 3600 },
    ]);

    const body = await readJson(request);
    if (body === null) {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const parsed = recoverSchema.safeParse(body);
    if (!parsed.success) return validationResponse(parsed.error);

    const found = await findAccountByKey(parsed.data.recoveryKey);
    if (!found) {
      throw new RoomApiError(
        404,
        "ACCOUNT_NOT_FOUND",
        "That recovery key doesn't match an account.",
      );
    }

    // Re-sign the same guest id so lifetime stats, crews and history follow.
    const guest: Guest = {
      id: found.guestId,
      nickname: found.nickname,
      avatar: found.avatar,
      createdAt: Date.parse(found.createdAt),
    };

    const response = roomJson({ guest });
    response.cookies.set(GUEST_COOKIE, encodeGuest(guest), guestCookieOptions);
    return response;
  } catch (error) {
    return roomErrorResponse(error);
  }
}