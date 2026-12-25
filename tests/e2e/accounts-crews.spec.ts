import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import {
  expect,
  test,
  type APIRequestContext,
  type Browser,
  type BrowserContext,
  type Page,
} from "@playwright/test";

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

const secret = bypassSecret();
const TRANSIENT =
  /ECONNRESET|ECONNREFUSED|EPIPE|ETIMEDOUT|EAI_AGAIN|socket hang up|fetch failed|network/i;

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

type Player = { context: BrowserContext; guestId: string; nickname: string };

async function newContext(
  browser: Browser,
  viewport: { width: number; height: number } = { width: 1024, height: 768 },
): Promise<BrowserContext> {
  const context = await browser.newContext({
    viewport,
    extraHTTPHeaders: secret
      ? { "x-vercel-protection-bypass": secret, "x-vercel-set-bypass-cookie": "true" }
      : {},
  });
  await context.addInitScript(() => sessionStorage.setItem("chaos-booted", "1"));
  return context;
}

async function newPlayer(
  browser: Browser,
  nickname: string,
  avatar: string,
): Promise<Player> {
  const context = await newContext(browser);
  const res = await withRetry(() =>
    context.request.post("/api/guest", { data: { nickname, avatar } }),
  );
  expect(res.status(), `create guest ${nickname}`).toBe(200);
  const body = await res.json();
  expect(body.guest.nickname).toBe(nickname);
  return { context, guestId: body.guest.id, nickname };
}

async function apiPost(request: APIRequestContext, url: string, data?: unknown) {
  return withRetry(() =>
    request.post(url, data === undefined ? undefined : { data }),
  );
}

async function apiGet(request: APIRequestContext, url: string) {
  return withRetry(() => request.get(url));
}

async function postJson(request: APIRequestContext, url: string, data?: unknown) {
  const res = await apiPost(request, url, data);
  const body = await res.json().catch(() => null);
  return { status: res.status(), body };
}

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

async function submitRecoveryKey(page: Page, key: string) {
  const input = page.locator("#recovery-key");
  const counter = page.locator(".app-code-status");
  // The form is server-rendered; input events before hydration are lost and a click falls
  // through to a native GET submit, so retry until React's character counter reacts.
  await expect(async () => {
    await input.fill("");
    await input.fill(key);
    await expect(counter).toContainText("Key looks complete.", { timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await page.getByRole("button", { name: "Recover profile" }).click();
}

const stamp = Date.now().toString().slice(-4);
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test("recovery-key accounts: claim, recover, rotate and rate limit", async ({ browser }) => {
  test.setTimeout(120_000);
  const player = await newPlayer(browser, `E2E-P5-A-${stamp}`, "violet");
  const fresh = await newContext(browser);
  const anon = await newContext(browser);
  try {
    const anonState = await apiGet(anon.request, "/api/account");
    expect(anonState.status()).toBe(401);

    const claim = await apiPost(player.context.request, "/api/account");
    expect(claim.status()).toBe(201);
    const claimBody = await claim.json();
    const key = claimBody.recoveryKey as string;
    expect(key).toMatch(/^[0-9A-Za-z]{16}$/);
    expect(claimBody.account.claimed).toBe(true);

    // Duplicate claim 409 (call 2 of 3 per-minute guest budget).
    const duplicate = await apiPost(player.context.request, "/api/account");
    expect(duplicate.status()).toBe(409);
    expect((await duplicate.json()).code).toBe("ACCOUNT_EXISTS");

    // Call 3 still hits the duplicate guard; call 4 trips the guest rate limit.
    const third = await apiPost(player.context.request, "/api/account");
    expect(third.status()).toBe(409);
    const limited = await apiPost(player.context.request, "/api/account");
    expect(limited.status()).toBe(429);
    expect((await limited.json()).code).toBe("RATE_LIMITED");

    const stateRes = await apiGet(player.context.request, "/api/account");
    expect(stateRes.status()).toBe(200);
    const stateText = await stateRes.text();
    expect(JSON.parse(stateText).account.claimed).toBe(true);
    expect(stateText).not.toContain(key);

    // Recover in a fresh browser with a grouped, lowercase key.
    const grouped = `${key.slice(0, 4)}-${key.slice(4, 8)}-${key.slice(8, 12)}-${key.slice(12)}`;
    const recovered = await postJson(fresh.request, "/api/account/recover", {
      recoveryKey: grouped.toLowerCase(),
    });
    expect(recovered.status).toBe(200);
    expect(recovered.body.guest.id).toBe(player.guestId);
    expect(recovered.body.guest.nickname).toBe(player.nickname);
    const freshState = await postJson(fresh.request, "/api/account/recover", {
      recoveryKey: "0000000000000000",
    });
    expect(freshState.status).toBe(404);
    expect(freshState.body.code).toBe("ACCOUNT_NOT_FOUND");
    const freshAccountRes = await apiGet(fresh.request, "/api/account");
    const freshAccount = await freshAccountRes.json();
    expect(freshAccount.account.claimed).toBe(true);
    expect(freshAccount.guest.id).toBe(player.guestId);

    // Rotate invalidates the old key immediately.
    const rotated = await postJson(player.context.request, "/api/account/rotate");
    expect(rotated.status).toBe(200);
    const newKey = rotated.body.recoveryKey as string;
    expect(newKey).toMatch(/^[0-9A-Za-z]{16}$/);
    expect(newKey).not.toBe(key);
    expect(rotated.body.account.rotatedAt).toBeTruthy();

    const oldKey = await postJson(fresh.request, "/api/account/recover", { recoveryKey: key });
    expect(oldKey.status).toBe(404);
    expect(oldKey.body.code).toBe("ACCOUNT_NOT_FOUND");
    expect(oldKey.body.error).toBe(freshState.body.error);

    const newKeyRecover = await postJson(fresh.request, "/api/account/recover", {
      recoveryKey: newKey,
    });
    expect(newKeyRecover.status).toBe(200);
    expect(newKeyRecover.body.guest.id).toBe(player.guestId);

    // Rotating without a claimed account is refused.
    const plain = await newPlayer(browser, `E2E-P5-N-${stamp}`, "lime");
    try {
      const noAccount = await postJson(plain.context.request, "/api/account/rotate");
      expect(noAccount.status).toBe(403);
      expect(noAccount.body.code).toBe("ACCOUNT_REQUIRED");
    } finally {
      await plain.context.close();
    }
  } finally {
    await anon.close();
    await fresh.close();
    await player.context.close();
  }
});

test("profile claim, recover and key rotation work in the browser", async ({ browser }) => {
  test.setTimeout(120_000);
  const player = await newPlayer(browser, `E2E-P5-UI-${stamp}`, "lime");
  const recover = await newContext(browser);
  const stale = await newContext(browser);
  try {
    const page = await player.context.newPage();
    const errors = trackErrors(page);

    await page.goto("/profile", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".profile-identity-name")).toHaveText(player.nickname);
    await expect(page.locator(".profile-status-chip")).toContainText("BROWSER ONLY");

    await page.getByRole("button", { name: "Save a recovery key" }).click();
    await expect(page.locator(".profile-key")).toBeVisible({ timeout: 15_000 });
    const shown = (await page.locator(".profile-key").innerText()).trim();
    expect(shown).toMatch(/^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/);
    const firstKey = shown.replace(/-/g, "");

    await page.getByRole("button", { name: "I've saved it" }).click();
    await expect(page.locator(".profile-key")).toHaveCount(0);
    await expect(page.locator(".profile-key-dates")).toBeVisible();
    await expect(page.locator(".profile-status-chip")).toContainText("KEY SAVED");

    await page.getByRole("button", { name: "Rotate key" }).click();
    await expect(page.locator(".profile-confirm")).toBeVisible();
    await page.getByRole("button", { name: "Rotate key" }).click();
    await expect(page.locator(".profile-key")).toBeVisible({ timeout: 15_000 });
    const rotatedShown = (await page.locator(".profile-key").innerText()).trim();
    expect(rotatedShown).toMatch(/^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/);
    const rotatedKey = rotatedShown.replace(/-/g, "");
    expect(rotatedKey).not.toBe(firstKey);
    await page.getByRole("button", { name: "I've saved it" }).click();
    await expect(page.locator(".profile-key")).toHaveCount(0);
    expect(errors, errors.join(" | ")).toEqual([]);

    // A fresh browser recovers the same profile with the rotated key.
    const recoverPage = await recover.newPage();
    const recoverErrors = trackErrors(recoverPage);
    await recoverPage.goto("/recover", { waitUntil: "domcontentloaded" });
    await submitRecoveryKey(recoverPage, rotatedShown);
    await recoverPage.waitForURL("**/profile", { timeout: 20_000 });
    await expect(recoverPage.locator(".profile-identity-name")).toHaveText(player.nickname);
    await expect(recoverPage.locator(".profile-status-chip")).toContainText("KEY SAVED");
    expect(recoverErrors, recoverErrors.join(" | ")).toEqual([]);

    // The rotated-away key is rejected with the friendly notice.
    const stalePage = await stale.newPage();
    await stalePage.goto("/recover", { waitUntil: "domcontentloaded" });
    await submitRecoveryKey(stalePage, shown);
    await expect(stalePage.locator(".app-notice--error")).toBeVisible({ timeout: 15_000 });
    await expect(stalePage.locator(".app-notice-title")).toContainText("KEY NOT RECOGNISED");
  } finally {
    await stale.close();
    await recover.close();
    await player.context.close();
  }
});

test("crews: create, join, leave, disband and tag a room", async ({ browser }) => {
  test.setTimeout(120_000);
  const owner = await newPlayer(browser, `E2E-P5-O-${stamp}`, "coral");
  const member = await newPlayer(browser, `E2E-P5-M-${stamp}`, "violet");
  const outsider = await newPlayer(browser, `E2E-P5-X-${stamp}`, "sky");
  const anon = await newContext(browser);
  let roomCode: string | null = null;
  const crewName = `E2E P5 Crew ${stamp}`;
  try {
    // Crew creation needs a claimed account.
    const unclaimed = await postJson(member.context.request, "/api/crews", {
      name: "E2E P5 Unclaimed",
      emblem: "coral",
    });
    expect(unclaimed.status).toBe(403);
    expect(unclaimed.body.code).toBe("ACCOUNT_REQUIRED");

    const claim = await apiPost(owner.context.request, "/api/account");
    expect(claim.status()).toBe(201);

    // Two invalid inputs, then a valid create (3 calls = the per-guest create budget).
    const shortName = await postJson(owner.context.request, "/api/crews", {
      name: "ab",
      emblem: "coral",
    });
    expect(shortName.status).toBe(422);
    const badEmblem = await postJson(owner.context.request, "/api/crews", {
      name: crewName,
      emblem: "black",
    });
    expect(badEmblem.status).toBe(422);
    const created = await postJson(owner.context.request, "/api/crews", {
      name: crewName,
      emblem: "coral",
    });
    expect(created.status).toBe(201);
    const crew = created.body.crew;
    expect(crew.code).toMatch(/^[A-Z0-9]{6}$/);
    expect(crew.name).toBe(crewName);

    // Anonymous crew detail.
    const detailRes = await apiGet(anon.request, `/api/crews/${crew.code}`);
    expect(detailRes.status()).toBe(200);
    const detail = await detailRes.json();
    expect(detail.crew.name).toBe(crewName);
    expect(detail.isMember).toBe(false);
    expect(detail.isOwner).toBe(false);
    expect(detail.members).toHaveLength(1);
    expect(detail.members[0].role).toBe("owner");
    expect(detail.members[0].guestId).toBe(owner.guestId);
    expect((await apiGet(anon.request, "/api/crews/ZZZZZZ")).status()).toBe(404);

    // Join with a lowercase code, then idempotent rejoin.
    const joined = await postJson(member.context.request, "/api/crews/join", {
      code: crew.code.toLowerCase(),
    });
    expect(joined.status).toBe(200);
    expect(joined.body.crew.code).toBe(crew.code);
    expect(joined.body.rejoined).toBe(false);
    const rejoined = await postJson(member.context.request, "/api/crews/join", {
      code: crew.code,
    });
    expect(rejoined.status).toBe(200);
    expect(rejoined.body.rejoined).toBe(true);

    // Browser: crew sheet, crews page, crew board and create-room selector.
    const page = await owner.context.newPage();
    const errors = trackErrors(page);

    await page.goto(`/crews/${crew.code}`, { waitUntil: "domcontentloaded" });
    await expect(page.locator(".crew-hero-name")).toHaveText(crewName);
    await expect(page.locator(".crew-status-chip")).toHaveText("OWNER");
    await expect(page.locator(".crew-member")).toHaveCount(2);
    await expect(page.locator(`a[href="/leaderboard?crew=${crew.code}"]`).first()).toBeVisible();

    await page.goto("/crews", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".crew-row").first()).toBeVisible();
    expect(await page.locator(".crew-row-name").allInnerTexts()).toContain(crewName);
    await expect(page.locator("#crew-name")).toHaveCount(1);
    await expect(page.locator("#crew-code")).toHaveCount(1);

    await page.goto(`/leaderboard?crew=${crew.code}`, { waitUntil: "domcontentloaded" });
    await expect(page.locator(".board-crew-name")).toHaveText(crewName);
    await expect(page.locator(".board-empty")).toBeVisible();
    await expect(page.locator(".board-row")).toHaveCount(0);

    await page.goto(`/create-room?crew=${crew.code}`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("#crew")).toHaveValue(crew.code, { timeout: 10_000 });
    await expect(page.locator(".app-preview-list")).toContainText(crewName);

    // Crew-tagged room.
    const outsiderRoom = await postJson(outsider.context.request, "/api/rooms", {
      game: "would-you-rather",
      maxPlayers: 4,
      crewCode: crew.code,
    });
    expect(outsiderRoom.status).toBe(403);
    expect(outsiderRoom.body.code).toBe("NOT_MEMBER");

    const createdRoom = await postJson(owner.context.request, "/api/rooms", {
      game: "would-you-rather",
      maxPlayers: 4,
      crewCode: crew.code,
    });
    expect(createdRoom.status).toBe(201);
    roomCode = createdRoom.body.roomCode;
    const snapshot = await (await apiGet(owner.context.request, `/api/rooms/${roomCode}`)).json();
    expect(snapshot.room.crew.code).toBe(crew.code);
    expect(snapshot.room.crew.name).toBe(crewName);

    const memberJoinRoom = await apiPost(member.context.request, "/api/rooms/join", {
      code: roomCode,
    });
    expect(memberJoinRoom.status()).toBe(200);

    await page.goto(`/room/${roomCode}`, { waitUntil: "domcontentloaded" });
    await expect(page.locator(".room-crew-chip")).toHaveAttribute("href", `/crews/${crew.code}`);
    await expect(page.locator(".room-facts")).toContainText(crewName);

    const nonHostRetag = await postJson(member.context.request, `/api/rooms/${roomCode}/crew`, {
      crewCode: null,
    });
    expect(nonHostRetag.status).toBe(403);
    expect(nonHostRetag.body.code).toBe("NOT_HOST");
    const cleared = await postJson(owner.context.request, `/api/rooms/${roomCode}/crew`, {
      crewCode: null,
    });
    expect(cleared.status).toBe(200);
    expect(cleared.body.crew).toBeNull();
    const retagged = await postJson(owner.context.request, `/api/rooms/${roomCode}/crew`, {
      crewCode: crew.code,
    });
    expect(retagged.status).toBe(200);
    expect(retagged.body.crew.code).toBe(crew.code);
    const unknownCrew = await postJson(owner.context.request, `/api/rooms/${roomCode}/crew`, {
      crewCode: "ZZZZZZ",
    });
    expect(unknownCrew.status).toBe(404);
    expect(unknownCrew.body.code).toBe("CREW_NOT_FOUND");

    expect(errors, errors.join(" | ")).toEqual([]);
    await page.close();

    // Owner / member / outsider rules.
    const outsiderLeave = await postJson(outsider.context.request, `/api/crews/${crew.code}/leave`);
    expect(outsiderLeave.status).toBe(403);
    expect(outsiderLeave.body.code).toBe("NOT_MEMBER");
    const ownerLeave = await postJson(owner.context.request, `/api/crews/${crew.code}/leave`);
    expect(ownerLeave.status).toBe(409);
    expect(ownerLeave.body.code).toBe("OWNER_CANNOT_LEAVE");
    const memberDisband = await postJson(member.context.request, `/api/crews/${crew.code}/disband`);
    expect(memberDisband.status).toBe(403);
    expect(memberDisband.body.code).toBe("NOT_OWNER");

    const left = await postJson(member.context.request, `/api/crews/${crew.code}/leave`);
    expect(left.status).toBe(200);
    expect(left.body.left).toBe(true);
    const afterLeave = await (await apiGet(outsider.context.request, `/api/crews/${crew.code}`)).json();
    expect(afterLeave.isMember).toBe(false);
    expect(afterLeave.members).toHaveLength(1);

    const back = await apiPost(member.context.request, "/api/crews/join", { code: crew.code });
    expect(back.status()).toBe(200);

    const disbanded = await postJson(owner.context.request, `/api/crews/${crew.code}/disband`);
    expect(disbanded.status).toBe(200);
    expect(disbanded.body.disbanded).toBe(true);
    const gone = await apiGet(anon.request, `/api/crews/${crew.code}`);
    expect(gone.status()).toBe(404);
    expect((await gone.json()).code).toBe("CREW_NOT_FOUND");
  } finally {
    if (roomCode) {
      await apiPost(owner.context.request, `/api/rooms/${roomCode}/cancel`).catch(() => {});
    }
    await anon.close();
    await outsider.context.close();
    await member.context.close();
    await owner.context.close();
  }
});

test("recap states: waiting room, unknown and malformed codes", async ({ browser }) => {
  test.setTimeout(120_000);
  const host = await newPlayer(browser, `E2E-P5-W-${stamp}`, "coral");
  let roomCode: string | null = null;
  try {
    const created = await postJson(host.context.request, "/api/rooms", {
      game: "would-you-rather",
      maxPlayers: 4,
    });
    expect(created.status).toBe(201);
    roomCode = created.body.roomCode;

    const waitRes = await apiGet(host.context.request, `/results/${roomCode}`);
    expect(waitRes.status()).toBe(200);
    const waitHtml = await waitRes.text();
    expect(waitHtml).toContain("still running");
    expect(waitHtml).toContain(`/room/${roomCode}`);
    expect(waitHtml).toMatch(/<meta name="robots" content="noindex/i);

    const ogContent = waitHtml.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
    expect(ogContent, "unfinished recap has og:image").toBeTruthy();
    const ogUrl = new URL(ogContent!);
    const ogRes = await apiGet(host.context.request, `${ogUrl.pathname}${ogUrl.search}`);
    expect(ogRes.status()).toBe(200);
    expect(ogRes.headers()["content-type"] ?? "").toContain("image/png");

    // Under cacheComponents the not-found UI can stream with HTTP 200 on Vercel,
    // so assert the rendered state and noindex rather than a status code.
    const unknown = await apiGet(host.context.request, "/results/ZZZZZZ");
    const unknownHtml = await unknown.text();
    expect(unknownHtml).toMatch(/<meta name="robots" content="noindex/i);

    const invalid = await apiGet(host.context.request, "/results/abc");
    const invalidHtml = await invalid.text();
    expect(invalidHtml).toMatch(/<meta name="robots" content="noindex/i);

    const page = await host.context.newPage();
    const errors = trackErrors(page);
    for (const code of ["ZZZZZZ", "abc"]) {
      await page.goto(`/results/${code}`, { waitUntil: "domcontentloaded" });
      await expect(
        page.getByRole("heading", { level: 1, name: /this room.*went dark/i }),
      ).toBeVisible();
    }
    await page.goto(`/results/${roomCode}`, { waitUntil: "domcontentloaded" });
    await expect(page.locator(".room-closed")).toBeVisible();
    await expect(page.locator(".room-closed")).toContainText("still running", { ignoreCase: true });
    await expect(page.getByRole("link", { name: "Open the room" })).toHaveAttribute(
      "href",
      `/room/${roomCode}`,
    );
    for (const width of [360, 1440]) {
      await page.setViewportSize({ width, height: width < 700 ? 844 : 900 });
      await page.waitForTimeout(250);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `unfinished recap overflow at ${width}`).toBeLessThanOrEqual(1);
    }
    expect(errors, errors.join(" | ")).toEqual([]);
    await page.close();
  } finally {
    if (roomCode) {
      await apiPost(host.context.request, `/api/rooms/${roomCode}/cancel`).catch(() => {});
    }
    await host.context.close();
  }
});

test("crew-tagged match feeds the crew board and the public recap", async ({ browser }) => {
  test.setTimeout(420_000);
  const host = await newPlayer(browser, `E2E-P5-H-${stamp}`, "coral");
  const mate = await newPlayer(browser, `E2E-P5-K-${stamp}`, "violet");
  const guest = await newPlayer(browser, `E2E-P5-G-${stamp}`, "sky");
  const anon = await newContext(browser);
  const crewName = `E2E P5 Board ${stamp}`;
  let roomCode: string | null = null;
  let crewCode: string | null = null;
  try {
    const claim = await apiPost(host.context.request, "/api/account");
    expect(claim.status()).toBe(201);
    const crewRes = await postJson(host.context.request, "/api/crews", {
      name: crewName,
      emblem: "lime",
    });
    expect(crewRes.status).toBe(201);
    crewCode = crewRes.body.crew.code;
    const mateJoin = await apiPost(mate.context.request, "/api/crews/join", { code: crewCode });
    expect(mateJoin.status()).toBe(200);

    const created = await postJson(host.context.request, "/api/rooms", {
      game: "hot-takes",
      maxPlayers: 6,
      crewCode,
    });
    expect(created.status).toBe(201);
    roomCode = created.body.roomCode;
    for (const player of [mate, guest]) {
      const join = await apiPost(player.context.request, "/api/rooms/join", { code: roomCode });
      expect(join.status(), `${player.nickname} joins`).toBe(200);
    }
    const started = await apiPost(host.context.request, `/api/rooms/${roomCode}/start`);
    expect(started.status()).toBe(200);

    const deadline = Date.now() + 300_000;
    const submitted = new Set<number>();
    let finalStatus = "";
    for (;;) {
      const snapRes = await apiGet(host.context.request, `/api/rooms/${roomCode}`);
      const snap = await snapRes.json();
      finalStatus = snap.room.status;
      if (finalStatus === "FINISHED") break;
      if (Date.now() > deadline) throw new Error(`match never finished (last ${finalStatus})`);
      if (finalStatus === "ROUND_SUBMISSION" && !submitted.has(snap.room.currentRound)) {
        submitted.add(snap.room.currentRound);
        await apiPost(host.context.request, `/api/rooms/${roomCode}/submissions`, { choice: "A" });
        await apiPost(mate.context.request, `/api/rooms/${roomCode}/submissions`, { choice: "B" });
        await apiPost(guest.context.request, `/api/rooms/${roomCode}/submissions`, { choice: "B" });
      }
      await apiPost(host.context.request, `/api/rooms/${roomCode}/tick`);
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    expect(finalStatus).toBe("FINISHED");
    expect(submitted.size).toBeGreaterThan(0);

    // Crew sheet and crew board pick the match up; global board still hides E2E rows.
    const detail = await (await apiGet(anon.request, `/api/crews/${crewCode}`)).json();
    expect(detail.members).toHaveLength(2);
    expect(detail.matches.map((match: { code: string }) => match.code)).toContain(roomCode);
    expect(detail.totals.matches).toBeGreaterThanOrEqual(1);
    expect(detail.totals.points).toBeGreaterThan(0);

    const boardRes = await apiGet(anon.request, `/api/leaderboard?crew=${crewCode}`);
    expect(boardRes.status()).toBe(200);
    const board = await boardRes.json();
    expect(board.scope).toBe("crew");
    expect(board.crew.code).toBe(crewCode);
    expect(board.rows).toHaveLength(2);
    expect(
      board.rows
        .map((row: { guestId: string }) => row.guestId)
        .sort(),
    ).toEqual([host.guestId, mate.guestId].sort());
    expect(board.rows[0].points).toBeGreaterThanOrEqual(board.rows[1].points);
    expect(board.rows[0].points).toBeGreaterThan(0);
    expect(board.rows.some((row: { guestId: string }) => row.guestId === guest.guestId)).toBe(
      false,
    );

    const globalRes = await apiGet(anon.request, "/api/leaderboard");
    expect(globalRes.status()).toBe(200);
    const globalBody = await globalRes.json();
    expect(globalBody.scope).toBe("global");
    expect(
      globalBody.rows.every((row: { nickname: string }) => !row.nickname.startsWith("E2E-")),
    ).toBe(true);

    // Public recap HTML, fetched without any guest cookie.
    const recapRes = await apiGet(anon.request, `/results/${roomCode}`);
    expect(recapRes.status()).toBe(200);
    const html = await recapRes.text();
    for (const player of [host, mate, guest]) {
      expect(html, `recap shows ${player.nickname}`).toContain(player.nickname);
      expect(html, `recap hides ${player.nickname}'s guest id`).not.toContain(player.guestId);
    }
    expect(html).toContain("Hot Takes");
    expect(html).toContain(crewName);
    expect(html).toMatch(/<meta name="robots" content="noindex/i);
    expect(html).toMatch(/<title>[^<]*takes Hot Takes/);
    expect(html).toContain("recap-standings");

    const ogContent = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
    const twContent = html.match(/<meta name="twitter:image" content="([^"]+)"/)?.[1];
    expect(ogContent, "recap has og:image").toBeTruthy();
    expect(twContent, "recap has twitter:image").toBeTruthy();
    const ogUrl = new URL(ogContent!);
    const ogRes = await apiGet(anon.request, `${ogUrl.pathname}${ogUrl.search}`);
    expect(ogRes.status()).toBe(200);
    expect(ogRes.headers()["content-type"] ?? "").toContain("image/png");
    const ogBytes = await ogRes.body();
    expect(ogBytes.length).toBeGreaterThan(40_000);
    expect(ogBytes.subarray(0, 8).equals(PNG_MAGIC), "recap OG is a PNG").toBe(true);

    // Browser: recap renders, fits six widths, copy + download work, no console errors.
    const context = await newContext(browser, { width: 1440, height: 900 });
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const page = await context.newPage();
    const errors = trackErrors(page);

    await page.goto(`/results/${roomCode}`, { waitUntil: "domcontentloaded" });
    await expect(page.locator(".recap-hero")).toBeVisible();
    await expect(page.locator(".recap-standings li")).toHaveCount(3);
    await expect(page.locator(".recap-standings li.is-champion")).toHaveCount(1);
    await expect(page.locator(".recap-actions button")).toHaveCount(3);
    await expect(page.locator(".recap-hero a.room-crew-chip")).toHaveAttribute(
      "href",
      `/crews/${crewCode}`,
    );
    const bodyText = await page.locator(".recap-page").innerText();
    expect(bodyText).not.toMatch(/undefined|NaN/);

    for (const width of [360, 390, 430, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: width < 700 ? 844 : 900 });
      await page.waitForTimeout(250);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `recap overflow at ${width}`).toBeLessThanOrEqual(1);
    }

    await page.setViewportSize({ width: 360, height: 844 });
    await expect(page.locator(".recap-standings .play-final-wins").first()).toBeVisible();
    await page.setViewportSize({ width: 1024, height: 900 });

    await page.getByRole("button", { name: "Copy link" }).click();
    await expect(page.getByRole("button", { name: "Link copied" })).toBeVisible();
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard.endsWith(`/results/${roomCode}`), clipboard).toBe(true);

    const downloadPromise = page.waitForEvent("download", { timeout: 30_000 });
    await page.getByRole("button", { name: "Download card" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe(`chaos-club-recap-${roomCode}.png`);
    const downloadPath = await download.path();
    expect(downloadPath, "download saved to disk").toBeTruthy();
    if (downloadPath) expect(statSync(downloadPath).size).toBeGreaterThan(40_000);
    await expect(page.locator(".recap-actions")).toContainText("Card saved");

    expect(errors, errors.join(" | ")).toEqual([]);
    await context.close();
  } finally {
    if (roomCode) {
      await apiPost(host.context.request, `/api/rooms/${roomCode}/cancel`).catch(() => {});
    }
    if (crewCode) {
      await apiPost(host.context.request, `/api/crews/${crewCode}/disband`).catch(() => {});
    }
    await anon.close();
    await guest.context.close();
    await mate.context.close();
    await host.context.close();
  }
});
