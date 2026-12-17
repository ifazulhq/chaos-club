import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { expect, test, type APIRequestContext } from "@playwright/test";

type RequestFactory = {
  request: {
    newContext(options: {
      baseURL: string;
      extraHTTPHeaders: Record<string, string>;
    }): Promise<APIRequestContext>;
  };
};

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

function bypassSecret(): string | undefined {
  if (process.env.VERCEL_AUTOMATION_BYPASS_SECRET) {
    return process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  }
  const envFile = path.join(process.cwd(), ".env.local");
  if (!existsSync(envFile)) return undefined;
  const line = readFileSync(envFile, "utf8")
    .split(/\r?\n/)
    .find((entry) => entry.startsWith("VERCEL_AUTOMATION_BYPASS_SECRET="));
  const raw = line?.slice("VERCEL_AUTOMATION_BYPASS_SECRET=".length).trim();
  return raw?.replace(/^["']|["']$/g, "") || undefined;
}

const headers: Record<string, string> = { origin: baseURL };
const secret = bypassSecret();
if (secret) headers["x-vercel-protection-bypass"] = secret;

const TRANSIENT = /ECONNRESET|ECONNREFUSED|EPIPE|ETIMEDOUT|EAI_AGAIN|socket hang up|fetch failed|network/i;

async function withRetry<T>(fn: () => Promise<T>, attempts = 4): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (!TRANSIENT.test(String((error as Error)?.message ?? error))) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
    }
  }
  throw lastError;
}

function get(ctx: APIRequestContext, url: string) {
  return withRetry(() => ctx.get(url));
}

function post(ctx: APIRequestContext, url: string, data?: unknown) {
  return withRetry(() => ctx.post(url, data === undefined ? undefined : { data }));
}

type Player = { ctx: APIRequestContext; guestId: string; nickname: string };

async function makeGuest(
  playwright: RequestFactory,
  nickname: string,
  avatar: string,
): Promise<Player> {
  const ctx = await playwright.request.newContext({ baseURL, extraHTTPHeaders: headers });
  const res = await post(ctx, "/api/guest", { nickname, avatar });
  expect(res.status(), `create guest ${nickname}`).toBe(200);
  const body = await res.json();
  return { ctx, guestId: body.guest.id, nickname };
}

async function snapshot(player: Player, code: string) {
  const res = await get(player.ctx, `/api/rooms/${code}`);
  expect(res.status(), "room snapshot").toBe(200);
  return res.json();
}

async function advanceTo(host: Player, code: string, status: string, maxMs = 90_000) {
  const started = Date.now();
  for (;;) {
    const snap = await snapshot(host, code);
    if (snap.room.status === status) return snap;
    if (Date.now() - started > maxMs) {
      throw new Error(`room ${code} never reached ${status} (last ${snap.room.status})`);
    }
    await post(host.ctx, `/api/rooms/${code}/tick`);
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
}

async function createRoom(host: Player, game: string, maxPlayers: number) {
  const res = await post(host.ctx, "/api/rooms", { game, maxPlayers });
  expect(res.status(), `create ${game} room`).toBe(201);
  const body = await res.json();
  expect(body.roomCode).toMatch(/^[A-Z0-9]{6}$/);
  return body.roomCode as string;
}

async function joinRoom(player: Player, code: string) {
  const res = await post(player.ctx, "/api/rooms/join", { code });
  expect(res.status(), `${player.nickname} joins`).toBe(200);
}

async function submit(player: Player, code: string, payload: Record<string, unknown>) {
  const res = await post(player.ctx, `/api/rooms/${code}/submissions`, payload);
  expect(res.status(), `${player.nickname} submits`).toBe(200);
}

async function cleanup(host: Player, code: string, players: Player[]) {
  await post(host.ctx, `/api/rooms/${code}/cancel`).catch(() => {});
  await Promise.all(players.map((p) => p.ctx.dispose()));
}

test("warmup reports a healthy database", async ({ request }) => {
  const res = await get(request, "/api/warmup");
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.ok, "database must be reachable (paused projects fail here)").toBe(true);
});

test("Hot Takes plays a full round across three contexts", async ({ playwright }) => {
  test.setTimeout(120_000);
  const host = await makeGuest(playwright, "E2E-HT-H", "coral");
  const second = await makeGuest(playwright, "E2E-HT-2", "violet");
  const third = await makeGuest(playwright, "E2E-HT-3", "lime");
  const players = [host, second, third];
  const code = await createRoom(host, "hot-takes", 8);

  try {
    await joinRoom(second, code);
    await joinRoom(third, code);

    const lobby = await snapshot(host, code);
    expect(lobby.room.gameSlug).toBe("hot-takes");
    expect(lobby.players).toHaveLength(3);
    expect(lobby.canStart).toBe(true);

    const start = await post(host.ctx, `/api/rooms/${code}/start`);
    expect(start.status()).toBe(200);

    const submission = await advanceTo(host, code, "ROUND_SUBMISSION");
    const payload = submission.round.publicPayload;
    expect(typeof payload.prompt).toBe("string");
    expect(payload.optionA).toBe("Agree");
    expect(payload.optionB).toBe("Disagree");

    await submit(host, code, { choice: "A" });
    await submit(second, code, { choice: "A" });
    await submit(third, code, { choice: "B" });

    const reveal = await advanceTo(host, code, "ROUND_REVEAL");
    expect(reveal.tally).toEqual({ A: 2, B: 1 });

    const scoring = await advanceTo(host, code, "ROUND_SCORING");
    expect(scoring.scores).toHaveLength(3);
    const totalPoints = scoring.scores.reduce(
      (sum: number, s: { points: number }) => sum + s.points,
      0,
    );
    expect(totalPoints).toBeGreaterThan(0);
    expect(scoring.scores.some((s: { won: boolean }) => s.won)).toBe(true);
  } finally {
    await cleanup(host, code, players);
  }
});

test("Superlatives plays a full round across four contexts", async ({ playwright }) => {
  test.setTimeout(120_000);
  const host = await makeGuest(playwright, "E2E-SU-H", "violet");
  const second = await makeGuest(playwright, "E2E-SU-2", "coral");
  const third = await makeGuest(playwright, "E2E-SU-3", "lime");
  const fourth = await makeGuest(playwright, "E2E-SU-4", "sky");
  const players = [host, second, third, fourth];
  const code = await createRoom(host, "superlatives", 8);

  try {
    await joinRoom(second, code);
    await joinRoom(third, code);
    await joinRoom(fourth, code);

    const lobby = await snapshot(host, code);
    expect(lobby.room.gameSlug).toBe("superlatives");
    expect(lobby.players).toHaveLength(4);
    expect(lobby.canStart).toBe(true);

    const start = await post(host.ctx, `/api/rooms/${code}/start`);
    expect(start.status()).toBe(200);

    const submission = await advanceTo(host, code, "ROUND_SUBMISSION");
    expect(typeof submission.round.publicPayload.prompt).toBe("string");

    // Everyone nominates the second player; that player nominates the host.
    await submit(host, code, { targetGuestId: second.guestId });
    await submit(second, code, { targetGuestId: host.guestId });
    await submit(third, code, { targetGuestId: second.guestId });
    await submit(fourth, code, { targetGuestId: second.guestId });

    const reveal = await advanceTo(host, code, "ROUND_REVEAL");
    expect(reveal.tally[second.guestId]).toBe(3);
    expect(reveal.tally[host.guestId]).toBe(1);
    // Self-nominations never appear in the tally.
    expect(reveal.tally[second.guestId]).not.toBe(4);

    const scoring = await advanceTo(host, code, "ROUND_SCORING");
    expect(scoring.scores).toHaveLength(4);
    const winner = scoring.scores.find(
      (s: { guestId: string }) => s.guestId === second.guestId,
    );
    expect(winner?.won).toBe(true);
  } finally {
    await cleanup(host, code, players);
  }
});

test("Would You Rather still works after the enum-to-text migration", async ({ playwright }) => {
  test.setTimeout(120_000);
  const host = await makeGuest(playwright, "E2E-WY-H", "violet");
  const second = await makeGuest(playwright, "E2E-WY-2", "coral");
  const third = await makeGuest(playwright, "E2E-WY-3", "lime");
  const players = [host, second, third];
  const code = await createRoom(host, "would-you-rather", 8);

  try {
    await joinRoom(second, code);
    await joinRoom(third, code);

    const lobby = await snapshot(host, code);
    expect(lobby.room.gameSlug).toBe("would-you-rather");
    expect(lobby.players).toHaveLength(3);
    expect(lobby.canStart).toBe(true);

    const start = await post(host.ctx, `/api/rooms/${code}/start`);
    expect(start.status()).toBe(200);

    const submission = await advanceTo(host, code, "ROUND_SUBMISSION");
    expect(typeof submission.round.publicPayload.optionA).toBe("string");
    expect(typeof submission.round.publicPayload.optionB).toBe("string");

    await submit(host, code, { choice: "A" });
    const afterSubmit = await snapshot(host, code);
    expect(afterSubmit.submission?.payload?.choice).toBe("A");
  } finally {
    await cleanup(host, code, players);
  }
});