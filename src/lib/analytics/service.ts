import "server-only";

import { z } from "zod";

import { supabaseAdmin } from "@/lib/supabase/server";

export const ANALYTICS_EVENT_NAMES = [
  "page_view",
  "room_created",
  "room_joined",
  "room_started",
  "match_finished",
] as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENT_NAMES)[number];

const eventSchema = z.object({
  name: z.enum(ANALYTICS_EVENT_NAMES),
  path: z.string().max(200).startsWith("/").optional(),
  visitorId: z
    .string()
    .regex(/^[A-Za-z0-9-]{8,64}$/)
    .optional(),
  locale: z.enum(["en", "bn"]).optional(),
  gameSlug: z
    .string()
    .max(40)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    .optional(),
  roomCode: z
    .string()
    .regex(/^[A-Z0-9]{6}$/)
    .optional(),
  metadata: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
});

export type AnalyticsEvent = z.input<typeof eventSchema>;

/** Fire-and-forget by contract: analytics must never break gameplay. */
export async function recordEvent(input: AnalyticsEvent): Promise<void> {
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) return;
  const event = parsed.data;

  try {
    const { error } = await supabaseAdmin()
      .from("analytics_events")
      .insert({
        name: event.name,
        path: event.path ?? null,
        visitor_id: event.visitorId ?? null,
        locale: event.locale ?? null,
        game_slug: event.gameSlug ?? null,
        room_code: event.roomCode ?? null,
        metadata: event.metadata ?? {},
      });
    if (error) throw error;
  } catch {
    // Swallow write failures; analytics is best-effort telemetry.
  }
}

function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie");
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(eq + 1).trim());
    } catch {
      return undefined;
    }
  }
  return undefined;
}

/** Anonymous visitor + locale cookies set by the client tracker and locale switcher. */
export function analyticsContextFromRequest(request: Request): {
  visitorId?: string;
  locale?: "en" | "bn";
} {
  const visitor = readCookie(request, "chaos-visitor");
  const locale = readCookie(request, "chaos-locale");
  return {
    visitorId:
      visitor && /^[A-Za-z0-9-]{8,64}$/.test(visitor) ? visitor : undefined,
    locale: locale === "en" || locale === "bn" ? locale : undefined,
  };
}

export async function recordMatchFinished(room: {
  id: string;
  code: string;
}): Promise<void> {
  try {
    const { data, error } = await supabaseAdmin()
      .from("rooms")
      .select("game_slug")
      .eq("id", room.id)
      .maybeSingle();
    if (error) throw error;
    await recordEvent({
      name: "match_finished",
      gameSlug: data?.game_slug ?? undefined,
      roomCode: room.code,
    });
  } catch {
    // Best-effort telemetry.
  }
}
