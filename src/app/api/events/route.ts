import { z } from "zod";

import { recordEvent } from "@/lib/analytics/service";
import { readJson, validationResponse } from "@/lib/http";
import {
  assertSameOrigin,
  clientIp,
  enforceRateLimit,
  roomErrorResponse,
  roomJson,
} from "@/lib/rooms/api";

// Client-side visitors may only report page views; room/match events are
// recorded server-side where they cannot be forged.
const pageViewSchema = z.object({
  name: z.literal("page_view"),
  path: z.string().trim().max(200).startsWith("/", "Path must start with /."),
  visitorId: z
    .string()
    .regex(/^[A-Za-z0-9-]{8,64}$/, "Invalid visitor id."),
  locale: z.enum(["en", "bn"]).optional(),
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const ip = clientIp(request);
    await enforceRateLimit([{ key: `events:ip:${ip}`, limit: 120, windowSeconds: 60 }]);

    const body = await readJson(request);
    if (body === null) {
      return roomJson({ error: "Send a JSON body." }, 400);
    }

    const parsed = pageViewSchema.safeParse(body);
    if (!parsed.success) return validationResponse(parsed.error);

    await enforceRateLimit([
      { key: `events:visitor:${parsed.data.visitorId}`, limit: 90, windowSeconds: 60 },
    ]);

    await recordEvent({
      name: "page_view",
      path: parsed.data.path,
      visitorId: parsed.data.visitorId,
      locale: parsed.data.locale,
    });

    return roomJson({ ok: true }, 202);
  } catch (error) {
    return roomErrorResponse(error);
  }
}
