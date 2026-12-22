import { getLeaderboard, normalizeCrewCode } from "@/lib/crews/service";
import { clientIp, enforceRateLimit, roomErrorResponse, roomJson } from "@/lib/rooms/api";

export async function GET(request: Request) {
  try {
    await enforceRateLimit([
      { key: `leaderboard:ip:${clientIp(request)}`, limit: 120, windowSeconds: 60 },
    ]);

    const crewParam = new URL(request.url).searchParams.get("crew");
    if (crewParam !== null) {
      const crewCode = normalizeCrewCode(crewParam);
      return roomJson(await getLeaderboard({ scope: "crew", crewCode, limit: 50 }));
    }

    return roomJson(await getLeaderboard({ scope: "global", limit: 50 }));
  } catch (error) {
    return roomErrorResponse(error);
  }
}
