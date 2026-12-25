import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";

const SHOT_DIR = path.join(process.cwd(), "docs", "screenshots", "phase-4");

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

type Player = { context: BrowserContext; guestId: string; nickname: string };

async function newPlayer(
  browser: Browser,
  nickname: string,
  avatar: string,
  viewport: { width: number; height: number },
): Promise<Player> {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 2,
    isMobile: viewport.width < 700,
    hasTouch: viewport.width < 700,
    extraHTTPHeaders: secret
      ? { "x-vercel-protection-bypass": secret, "x-vercel-set-bypass-cookie": "true" }
      : {},
  });
  await context.addInitScript(() => sessionStorage.setItem("chaos-booted", "1"));

  const res = await withRetry(() =>
    context.request.post("/api/guest", { data: { nickname, avatar } }),
  );
  expect(res.status(), `create guest ${nickname}`).toBe(200);
  const body = await res.json();
  return { context, guestId: body.guest.id, nickname };
}

async function apiPost(player: Player, url: string, data?: unknown) {
  return withRetry(() =>
    player.context.request.post(url, data === undefined ? undefined : { data }),
  );
}

async function apiGet(player: Player, url: string) {
  return withRetry(() => player.context.request.get(url));
}

async function createRoom(host: Player, game: string, maxPlayers: number) {
  const res = await apiPost(host, "/api/rooms", { game, maxPlayers });
  expect(res.status(), `create ${game} room`).toBe(201);
  const body = await res.json();
  expect(body.roomCode).toMatch(/^[A-Z0-9]{6}$/);
  return body.roomCode as string;
}

async function joinRoom(player: Player, code: string) {
  const res = await apiPost(player, "/api/rooms/join", { code });
  expect(res.status(), `${player.nickname} joins`).toBe(200);
}

async function status(host: Player, code: string) {
  const res = await apiGet(host, `/api/rooms/${code}`);
  expect(res.status()).toBe(200);
  const body = await res.json();
  return body.room.status as string;
}

async function waitForStatus(host: Player, code: string, wanted: string, maxMs = 90_000) {
  const started = Date.now();
  for (;;) {
    const current = await status(host, code);
    if (current === wanted) return;
    if (Date.now() - started > maxMs) {
      throw new Error(`room ${code} never reached ${wanted} (last ${current})`);
    }
    await apiPost(host, `/api/rooms/${code}/tick`);
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
}

async function teardown(host: Player, code: string, players: Player[]) {
  await apiPost(host, `/api/rooms/${code}/cancel`).catch(() => {});
  await Promise.all(players.map((player) => player.context.close().catch(() => {})));
}

async function clock(host: Player, code: string) {
  const res = await apiGet(host, `/api/rooms/${code}`);
  expect(res.status()).toBe(200);
  const body = await res.json();
  return {
    status: body.room.status as string,
    round: body.room.currentRound as number,
    deadline: body.room.deadlineAt as string | null,
    serverTime: body.room.serverTime as string,
  };
}

// The ring restarts whenever the phase rolls over, so only compare offsets
// inside one submission window that the server still reports unchanged.
async function expectRingDrains(page: Page, host: Player, code: string) {
  const readOffset = () =>
    page
      .locator(".play-ring-value")
      .evaluate((node) => Number(node.getAttribute("stroke-dashoffset")));

  for (let attempt = 0; attempt < 6; attempt += 1) {
    await waitForStatus(host, code, "ROUND_SUBMISSION");
    const before = await clock(host, code);
    const remaining = before.deadline
      ? Date.parse(before.deadline) - Date.parse(before.serverTime)
      : 0;

    if (remaining < 6000) {
      await page.waitForTimeout(Math.max(remaining, 0) + 500);
      continue;
    }

    const first = await readOffset();
    await page.waitForTimeout(1200);
    const second = await readOffset();
    const after = await clock(host, code);

    if (
      after.status === "ROUND_SUBMISSION" &&
      after.round === before.round &&
      after.deadline === before.deadline
    ) {
      expect(second, "ring must drain as the deadline approaches").toBeGreaterThan(first);
      return;
    }
  }

  throw new Error(`room ${code} never held a submission window long enough to measure the ring`);
}

const PHONE = { width: 390, height: 844 };

test.describe("in-room polish", () => {
  test.setTimeout(180_000);

  test("synced start countdown and timer ring on a phone", async ({ browser }) => {
    const host = await newPlayer(browser, "E2E-P4-H", "violet", PHONE);
    const second = await newPlayer(browser, "E2E-P4-2", "coral", PHONE);
    const third = await newPlayer(browser, "E2E-P4-3", "lime", PHONE);
    const players = [host, second, third];
    const code = await createRoom(host, "hot-takes", 6);

    try {
      await joinRoom(second, code);
      await joinRoom(third, code);

      const page = await host.context.newPage();
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(String(error)));
      await page.goto(`/room/${code}`, { waitUntil: "domcontentloaded" });
      await expect(page.locator(".room-code")).toContainText(code);

      // STARTING only lasts countdown_seconds, so land on /play directly.
      await apiPost(host, `/api/rooms/${code}/start`);
      await page.goto(`/room/${code}/play`, { waitUntil: "domcontentloaded" });

      // popLayout keeps the exiting digit mounted, so target the first node.
      const countdown = page.locator(".play-countdown-value").first();
      await expect(countdown).toBeVisible({ timeout: 20_000 });
      await expect(countdown).toHaveText(/^[1-9]$|^GO$/, { timeout: 20_000 });
      await page.screenshot({
        path: path.join(SHOT_DIR, "countdown-390.png"),
        animations: "disabled",
      });

      // A timed phase must show the ring, and the ring must actually drain.
      await expect(page.locator(".play-ring-value")).toBeVisible({ timeout: 20_000 });
      await expectRingDrains(page, host, code);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, "no horizontal overflow at 390px").toBeLessThanOrEqual(1);
      await page.screenshot({
        path: path.join(SHOT_DIR, "ring-390.png"),
        animations: "disabled",
      });
      expect(errors, "no uncaught page errors").toEqual([]);
    } finally {
      await teardown(host, code, players);
    }
  });

  test("reveal animates in on a phone", async ({ browser }) => {
    const host = await newPlayer(browser, "E2E-P4-RH", "violet", PHONE);
    const second = await newPlayer(browser, "E2E-P4-R2", "coral", PHONE);
    const third = await newPlayer(browser, "E2E-P4-R3", "lime", PHONE);
    const players = [host, second, third];
    const code = await createRoom(host, "hot-takes", 6);

    try {
      await joinRoom(second, code);
      await joinRoom(third, code);
      await apiPost(host, `/api/rooms/${code}/start`);

      const page = await host.context.newPage();
      await page.addInitScript(() => {
        const w = window as unknown as { __vibes: number[][] };
        w.__vibes = [];
        localStorage.setItem("chaos-sound", "on");
        navigator.vibrate = ((pattern: unknown) => {
          w.__vibes.push(Array.isArray(pattern) ? pattern : [pattern as number]);
          return true;
        }) as typeof navigator.vibrate;
      });
      await page.goto(`/room/${code}/play`, { waitUntil: "domcontentloaded" });
      await waitForStatus(host, code, "ROUND_SUBMISSION");

      await apiPost(host, `/api/rooms/${code}/submissions`, { choice: "A" });
      await apiPost(second, `/api/rooms/${code}/submissions`, { choice: "A" });
      await apiPost(third, `/api/rooms/${code}/submissions`, { choice: "B" });

      const reveal = page.locator(".wyr-reveal");
      await expect(reveal).toBeVisible({ timeout: 30_000 });
      await expect(page.locator(".wyr-bar span").first()).toBeVisible();
      await page.waitForTimeout(900);
      await page.screenshot({
        path: path.join(SHOT_DIR, "reveal-390.png"),
        animations: "disabled",
      });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);
      const vibes = await page.evaluate(
        () => (window as unknown as { __vibes: number[][] }).__vibes.length,
      );
      expect(vibes, "haptics fire on submit/reveal when enabled").toBeGreaterThan(0);
    } finally {
      await teardown(host, code, players);
    }
  });

  test("sound is muted by default and the toggle persists", async ({ browser }) => {
    const player = await newPlayer(browser, "E2E-P4-SND", "sky", PHONE);
    try {
      const page = await player.context.newPage();
      await page.goto("/games", { waitUntil: "domcontentloaded" });
      const toggle = page.getByRole("button", { name: /sound and haptics/i });
      await expect(toggle).toHaveAttribute("aria-pressed", "false");
      expect(
        await page.evaluate(() => localStorage.getItem("chaos-sound")),
        "no stored preference means muted",
      ).toBeNull();

      // SSR markup paints before hydration; a click that lands early is lost, so retry until React handles it.
      await expect(async () => {
        if ((await toggle.getAttribute("aria-pressed")) !== "true") await toggle.click();
        await expect(toggle).toHaveAttribute("aria-pressed", "true", { timeout: 1000 });
      }).toPass({ timeout: 15_000 });
      expect(await page.evaluate(() => localStorage.getItem("chaos-sound"))).toBe("on");

      await page.reload({ waitUntil: "domcontentloaded" });
      await expect(toggle).toHaveAttribute("aria-pressed", "true");

      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-pressed", "false");
      expect(await page.evaluate(() => localStorage.getItem("chaos-sound"))).toBe("off");
    } finally {
      await player.context.close().catch(() => {});
    }
  });

  test("emotes broadcast between players", async ({ browser }) => {
    const host = await newPlayer(browser, "E2E-P4-EH", "violet", PHONE);
    const second = await newPlayer(browser, "E2E-P4-E2", "coral", PHONE);
    const third = await newPlayer(browser, "E2E-P4-E3", "lime", PHONE);
    const players = [host, second, third];
    const code = await createRoom(host, "hot-takes", 6);

    try {
      await joinRoom(second, code);
      await joinRoom(third, code);
      await apiPost(host, `/api/rooms/${code}/start`);
      await waitForStatus(host, code, "ROUND_SUBMISSION");

      const hostPage = await host.context.newPage();
      const peerPage = await second.context.newPage();
      await hostPage.goto(`/room/${code}/play`, { waitUntil: "domcontentloaded" });
      await peerPage.goto(`/room/${code}/play`, { waitUntil: "domcontentloaded" });
      await expect(hostPage.locator(".play-emote-bar")).toBeVisible({ timeout: 20_000 });
      await expect(peerPage.locator(".play-emote-bar")).toBeVisible({ timeout: 20_000 });
      await expect(hostPage.getByRole("button", { name: "React: Fire" })).toBeEnabled();
      await expect(peerPage.getByRole("button", { name: "React: Fire" })).toBeEnabled();

      await hostPage.getByRole("button", { name: "React: Fire" }).click();
      await expect(hostPage.locator(".play-emote-float")).toHaveCount(1);
      await expect(peerPage.locator(".play-emote-float")).toHaveCount(1, { timeout: 15_000 });
      await expect(peerPage.locator(".play-emote-name")).toHaveText("E2E-P4-EH");
      await peerPage.screenshot({
        path: path.join(SHOT_DIR, "emote-390.png"),
        animations: "disabled",
      });
    } finally {
      await teardown(host, code, players);
    }
  });

  test("full match ends on a podium with confetti, smooth under CPU throttle", async ({
    browser,
  }) => {
    test.setTimeout(300_000);
    const host = await newPlayer(browser, "E2E-P4-FH", "violet", PHONE);
    const second = await newPlayer(browser, "E2E-P4-F2", "coral", PHONE);
    const third = await newPlayer(browser, "E2E-P4-F3", "lime", PHONE);
    const players = [host, second, third];
    const code = await createRoom(host, "hot-takes", 6);
    let rematchCode: string | null = null;

    try {
      await joinRoom(second, code);
      await joinRoom(third, code);
      await apiPost(host, `/api/rooms/${code}/start`);

      const page = await host.context.newPage();
      await page.addInitScript(() => {
        const w = window as unknown as {
          __frames: number[];
          __longtasks: number[];
        };
        w.__frames = [];
        w.__longtasks = [];
        let last = performance.now();
        const loop = (t: number) => {
          w.__frames.push(t - last);
          last = t;
          requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) w.__longtasks.push(entry.duration);
        }).observe({ entryTypes: ["longtask"] });
      });
      await page.goto(`/room/${code}/play`, { waitUntil: "domcontentloaded" });

      const cdp = await host.context.newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

      const matchDeadline = Date.now() + 240_000;
      let submittedRound = -1;
      for (;;) {
        const res = await apiGet(host, `/api/rooms/${code}`);
        const snap = await res.json();
        if (snap.room.status === "FINISHED") break;
        if (Date.now() > matchDeadline) {
          throw new Error(`match never finished (last ${snap.room.status})`);
        }
        if (
          snap.room.status === "ROUND_SUBMISSION" &&
          snap.room.currentRound !== submittedRound
        ) {
          submittedRound = snap.room.currentRound;
          await apiPost(host, `/api/rooms/${code}/submissions`, { choice: "A" });
          await apiPost(second, `/api/rooms/${code}/submissions`, { choice: "A" });
          await apiPost(third, `/api/rooms/${code}/submissions`, { choice: "B" });
        }
        await apiPost(host, `/api/rooms/${code}/tick`);
        await new Promise((resolve) => setTimeout(resolve, 400));
      }

      await expect(page.locator(".play-podium")).toBeVisible({ timeout: 30_000 });
      await expect(page.locator(".play-confetti")).toHaveCount(1);
      await expect(page.locator(".play-award").first()).toBeVisible();
      await page.waitForTimeout(600);
      await page.screenshot({
        path: path.join(SHOT_DIR, "final-390.png"),
        animations: "disabled",
      });

      const perf = await page.evaluate(() => {
        const w = window as unknown as { __frames: number[]; __longtasks: number[] };
        const frames = [...w.__frames].sort((a, b) => a - b);
        const p95 = frames[Math.floor(frames.length * 0.95)] ?? 0;
        return { p95, longtasks: w.__longtasks.length, samples: frames.length };
      });
      expect(perf.samples, "frame probe collected samples").toBeGreaterThan(50);
      expect(perf.p95, `p95 frame delta under 4x throttle was ${perf.p95}ms`).toBeLessThan(90);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);

      // Rematch: host starts a fresh room and every player is carried over.
      const peerPage = await second.context.newPage();
      const thirdPage = await third.context.newPage();
      await peerPage.goto(`/room/${code}/play`, { waitUntil: "domcontentloaded" });
      await thirdPage.goto(`/room/${code}/play`, { waitUntil: "domcontentloaded" });
      await expect(peerPage.locator(".play-final")).toBeVisible({ timeout: 20_000 });
      await expect(thirdPage.locator(".play-final")).toBeVisible({ timeout: 20_000 });

      const again = page.getByRole("button", { name: /play again with this crew/i });
      await expect(again).toBeVisible();
      await again.click();

      await expect(page).toHaveURL(/\/room\/[A-Z0-9]{6}$/, { timeout: 20_000 });
      const newCode = page.url().split("/room/")[1];
      expect(newCode).not.toBe(code);
      rematchCode = newCode;

      await expect(peerPage).toHaveURL(new RegExp(`/room/${newCode}$`), { timeout: 20_000 });
      await expect(thirdPage).toHaveURL(new RegExp(`/room/${newCode}$`), { timeout: 20_000 });

      const fresh = await apiGet(host, `/api/rooms/${newCode}`);
      const freshBody = await fresh.json();
      expect(freshBody.room.status).toBe("WAITING");
      expect(freshBody.players).toHaveLength(3);
      await page.screenshot({
        path: path.join(SHOT_DIR, "rematch-390.png"),
        animations: "disabled",
      });
    } finally {
      if (rematchCode) await apiPost(host, `/api/rooms/${rematchCode}/cancel`).catch(() => {});
      await teardown(host, code, players);
    }
  });

  test("polish layout holds across six widths", async ({ browser }) => {
    test.setTimeout(300_000);
    const host = await newPlayer(browser, "E2E-P4-WH", "violet", { width: 1024, height: 768 });
    const second = await newPlayer(browser, "E2E-P4-W2", "coral", { width: 1024, height: 768 });
    const third = await newPlayer(browser, "E2E-P4-W3", "lime", { width: 1024, height: 768 });
    const players = [host, second, third];
    const code = await createRoom(host, "hot-takes", 6);
    const widths = [360, 390, 430, 768, 1024, 1440];

    try {
      await joinRoom(second, code);
      await joinRoom(third, code);
      await apiPost(host, `/api/rooms/${code}/start`);

      const page = await host.context.newPage();
      await page.goto(`/room/${code}/play`, { waitUntil: "domcontentloaded" });
      await waitForStatus(host, code, "ROUND_SUBMISSION");
      await apiPost(host, `/api/rooms/${code}/submissions`, { choice: "A" });
      await apiPost(second, `/api/rooms/${code}/submissions`, { choice: "A" });
      await apiPost(third, `/api/rooms/${code}/submissions`, { choice: "B" });
      await waitForStatus(host, code, "ROUND_REVEAL");
      await expect(page.locator(".wyr-reveal")).toBeVisible({ timeout: 20_000 });

      const overflowAt = () =>
        page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );

      for (const width of widths) {
        await page.setViewportSize({ width, height: 844 });
        await page.waitForTimeout(350);
        expect(await overflowAt(), `no horizontal overflow at ${width}px`).toBeLessThanOrEqual(1);
        await page.screenshot({
          path: path.join(SHOT_DIR, `reveal-${width}.png`),
          animations: "disabled",
        });
      }

      const matchDeadline = Date.now() + 200_000;
      let submittedRound = -1;
      for (;;) {
        const res = await apiGet(host, `/api/rooms/${code}`);
        const snap = await res.json();
        if (snap.room.status === "FINISHED") break;
        if (Date.now() > matchDeadline) throw new Error(`match never finished (${snap.room.status})`);
        if (snap.room.status === "ROUND_SUBMISSION" && snap.room.currentRound !== submittedRound) {
          submittedRound = snap.room.currentRound;
          await apiPost(host, `/api/rooms/${code}/submissions`, { choice: "A" });
          await apiPost(second, `/api/rooms/${code}/submissions`, { choice: "A" });
          await apiPost(third, `/api/rooms/${code}/submissions`, { choice: "B" });
        }
        await apiPost(host, `/api/rooms/${code}/tick`);
        await new Promise((resolve) => setTimeout(resolve, 400));
      }

      await expect(page.locator(".play-podium")).toBeVisible({ timeout: 30_000 });
      for (const width of widths) {
        await page.setViewportSize({ width, height: 844 });
        await page.waitForTimeout(350);
        expect(await overflowAt(), `no horizontal overflow at ${width}px`).toBeLessThanOrEqual(1);
        await page.screenshot({
          path: path.join(SHOT_DIR, `final-${width}.png`),
          animations: "disabled",
        });
      }
    } finally {
      await teardown(host, code, players);
    }
  });
});