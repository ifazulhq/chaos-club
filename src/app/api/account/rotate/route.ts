import { getAccountState, rotateAccountKey } from "@/lib/accounts/service";
import {
  assertSameOrigin,
  clientIp,
  enforceRateLimit,
  requireGuest,
  roomErrorResponse,
  roomJson,
} from "@/lib/rooms/api";
import { RoomApiError } from "@/lib/rooms/errors";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const guest = await requireGuest();

    await enforceRateLimit([
      { key: `account:rotate:guest:${guest.id}`, limit: 3, windowSeconds: 300 },
      { key: `account:rotate:ip:${clientIp(request)}`, limit: 10, windowSeconds: 300 },
    ]);

    const state = await getAccountState(guest.id);
    if (!state.claimed) {
      throw new RoomApiError(403, "ACCOUNT_REQUIRED", "Save a recovery key before doing that.");
    }

    const rotated = await rotateAccountKey(guest.id);
    return roomJson({
      recoveryKey: rotated.recoveryKey,
      account: { claimed: true, createdAt: state.createdAt, rotatedAt: rotated.rotatedAt },
    });
  } catch (error) {
    return roomErrorResponse(error);
  }
}