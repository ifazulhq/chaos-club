import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";

import { AVATAR_IDS } from "@/config/avatars";
import type { Guest, GuestProfileInput } from "@/lib/guest-shared";

export const GUEST_COOKIE = "chaos_guest";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

const payloadSchema = z.object({
  v: z.literal(1),
  id: z.string().min(1),
  nickname: z.string().min(1).max(32),
  avatar: z.enum(AVATAR_IDS),
  createdAt: z.number(),
});

function signingSecret() {
  const secret = process.env.GUEST_COOKIE_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("GUEST_COOKIE_SECRET must be set to at least 16 characters in production.");
  }
  return "chaos-club-local-development-secret";
}

function sign(body: string) {
  return createHmac("sha256", signingSecret()).update(body).digest();
}

export function encodeGuest(guest: Guest) {
  const body = Buffer.from(JSON.stringify({ v: 1, ...guest })).toString("base64url");
  const signature = sign(body).toString("base64url");
  return `${body}.${signature}`;
}

export function decodeGuest(token: string): Guest | null {
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;

  const expected = sign(body);
  const received = Buffer.from(signature, "base64url");
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return null;
  }

  try {
    const parsed = payloadSchema.safeParse(JSON.parse(Buffer.from(body, "base64url").toString()));
    if (!parsed.success) return null;
    return {
      id: parsed.data.id,
      nickname: parsed.data.nickname,
      avatar: parsed.data.avatar,
      createdAt: parsed.data.createdAt,
    };
  } catch {
    return null;
  }
}

export async function readGuest(): Promise<Guest | null> {
  const store = await cookies();
  const token = store.get(GUEST_COOKIE)?.value;
  if (!token) return null;
  return decodeGuest(token);
}

export function buildGuest(input: GuestProfileInput, existing?: Guest | null): Guest {
  return {
    id: existing?.id ?? randomUUID(),
    nickname: input.nickname,
    avatar: input.avatar,
    createdAt: existing?.createdAt ?? Date.now(),
  };
}

export const guestCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: MAX_AGE_SECONDS,
};

export function roomsBackendConfigured() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  return Boolean(url && process.env.SUPABASE_SERVICE_ROLE_KEY);
}
