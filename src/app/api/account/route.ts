import { claimAccount, getAccountState, getGuestHistory } from "@/lib/accounts/service";
import {
  assertSameOrigin,
  clientIp,
  enforceRateLimit,
  requireGuest,
  roomErrorResponse,
  roomJson,
} from "@/lib/rooms/api";
import { syncGuest } from "@/lib/rooms/service";

export async function GET() {
  try {
    const guest = await requireGuest();
    await enforceRateLimit([
      { key: `account:get:guest:${guest.id}`, limit: 60, windowSeconds: 60 },
    ]);

    const [account, history] = await Promise.all([
      getAccountState(guest.id),
      getGuestHistory(guest.id),
    ]);
    return roomJson({ guest, account, history });
  } catch (error) {
    return roomErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const guest = await requireGuest();

    await enforceRateLimit([
      { key: `account:claim:guest:${guest.id}`, limit: 3, windowSeconds: 60 },
      { key: `account:claim:ip:${clientIp(request)}`, limit: 10, windowSeconds: 60 },
    ]);

    await syncGuest(guest);
    const claimed = await claimAccount(guest.id);
    const account = await getAccountState(guest.id);

    return roomJson({ recoveryKey: claimed.recoveryKey, account }, 201);
  } catch (error) {
    return roomErrorResponse(error);
  }
}