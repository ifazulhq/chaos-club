import { existsSync, readFileSync } from "node:fs";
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
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";
const isRemote = !/^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(baseURL);
const TRANSIENT =
  /ECONNRESET|ECONNREFUSED|EPIPE|ETIMEDOUT|EAI_AGAIN|socket hang up|fetch failed|network/i;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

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

function apiHeaders(origin = baseURL): Record<string, string> {
  const headers: Record<string, string> = { origin };
  if (secret) headers["x-vercel-protection-bypass"] = secret;
  return headers;
}

type Player = {
  context: BrowserContext;
  page: Page;
  guestId: string;
  nickname: string;
};

async function newContext(
  browser: Browser,
  viewport: { width: number; height: number } = { width: 390, height: 844 },
): Promise<BrowserContext> {
  const context = await browser.newContext({
    viewport,
    extraHTTPHeaders: secret ? { "x-vercel-protection-bypass": secret } : {},
  });
  await context.addInitScript(() => {
    sessionStorage.setItem("chaos-booted", "1");
    try {
      localStorage.setItem("chaos-visitor", "E2E-P6-VISITOR1");
    } catch {
      // Storage can be unavailable on about:blank frames.
    }
  });
  return context;
}

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${String(error)}`));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    // Preview deployments sit behind Vercel SSO; the service-worker fetch is
    // redirected there and Chromium logs it even though gameplay is unaffected.
    if (secret && /script resource is behind a redirect/i.test(text)) return;
    errors.push(`console: ${text}`);
  });
  return errors;
}

async function newPlayer(
  browser: Browser,
  nickname: string,
  avatar: string,
  viewport?: { width: number; height: number },
): Promise<Player> {
  const context = await newContext(browser, viewport);
  const res = await withRetry(() =>
    context.request.post("/api/guest", { data: { nickname, avatar } }),
  );
  expect(res.status(), `create guest ${nickname}`).toBe(200);
  const body = await res.json();
  const page = await context.newPage();
  return { context, page, guestId: body.guest.id, nickname };
}

async function postJson(request: APIRequestContext, url: string, data?: unknown) {
  const res = await withRetry(() =>
    request.post(url, data === undefined ? undefined : { data }),
  );
  return { status: res.status(), body: await res.json().catch(() => null) };
}

async function snapshot(request: APIRequestContext, code: string) {
  const res = await withRetry(() => request.get(`/api/rooms/${code}`));
  expect(res.status(), "room snapshot").toBe(200);
  return res.json();
}

async function setupRoom(
  browser: Browser,
  names: string[],
  avatars: string[],
  game: string,
  maxPlayers = 4,
): Promise<{ players: Player[]; code: string }> {
  const players = await Promise.all(
    names.map((name, index) => newPlayer(browser, name, avatars[index] ?? "violet")),
  );
  const [host, ...others] = players;
  const created = await postJson(host.context.request, "/api/rooms", { game, maxPlayers });
  expect(created.status, `create ${game} room`).toBe(201);
  const code = created.body.roomCode as string;
  for (const player of others) {
    const joined = await postJson(player.context.request, "/api/rooms/join", { code });
    expect(joined.status, `${player.nickname} joins`).toBe(200);
  }
  const started = await postJson(host.context.request, `/api/rooms/${code}/start`);
  expect(started.status, "start room").toBe(200);
  return { players, code };
}

async function teardown(players: Player[], code: string) {
  const [host] = players;
  if (host) await postJson(host.context.request, `/api/rooms/${code}/cancel`).catch(() => {});
  await Promise.all(players.map((player) => player.context.close().catch(() => {})));
}

test.describe("i18n (EN + BN)", () => {
  test("language toggle switches, persists and holds across pages", async ({ browser }) => {
    test.setTimeout(90_000);
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      locale: "en-US",
      extraHTTPHeaders: secret ? { "x-vercel-protection-bypass": secret } : {},
    });
    await context.addInitScript(() => {
      sessionStorage.setItem("chaos-booted", "1");
      try {
        localStorage.setItem("chaos-visitor", "E2E-P6-VISITOR1");
      } catch {
        // Storage can be unavailable on about:blank frames.
      }
    });
    const page = await context.newPage();
    const errors = trackErrors(page);

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("data-locale", "en");
    const toggle = page.locator(".lang-toggle:visible").first();
    await expect(toggle).toBeVisible();

    // Retry the click until React hydration is live and the store reacts.
    await expect(async () => {
      await toggle.locator('button[lang="bn"]').click();
      await expect(page.locator("html")).toHaveAttribute("lang", "bn", { timeout: 1500 });
    }).toPass({ timeout: 20_000 });

    await expect(page.locator("html")).toHaveAttribute("data-locale", "bn");
    expect(await context.cookies()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "chaos-locale", value: "bn" }),
      ]),
    );
    await expect(page.locator("body")).toContainText("৮টি গেম। একটাই গ্রুপ চ্যাট।");
    await expect(page.locator("header")).toContainText("গেমস");

    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("lang", "bn");
    await expect(page.locator('.lang-toggle:visible button[lang="bn"]').first()).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    for (const route of ["/games", "/how-to-play", "/create-room", "/join"]) {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.locator("html"), route).toHaveAttribute("lang", "bn");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `horizontal overflow on ${route}`).toBeLessThanOrEqual(1);
    }
    await expect(page.locator("body")).toContainText("রুমে যোগ দিন");

    expect(errors, `errors: ${errors.join(" | ")}`).toHaveLength(0);
    await context.close();
  });

  test("Bengali browser auto-detects, French falls back to English", async ({ browser }) => {
    const bnContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      locale: "bn-BD",
      extraHTTPHeaders: secret ? { "x-vercel-protection-bypass": secret } : {},
    });
    await bnContext.addInitScript(() => {
      sessionStorage.setItem("chaos-booted", "1");
      try {
        localStorage.setItem("chaos-visitor", "E2E-P6-VISITOR1");
      } catch {
        // Storage can be unavailable on about:blank frames.
      }
    });
    const bnPage = await bnContext.newPage();
    await bnPage.goto("/", { waitUntil: "domcontentloaded" });
    await expect(bnPage.locator("html")).toHaveAttribute("lang", "bn");
    await expect(bnPage.locator("html")).toHaveAttribute("data-locale", "bn");
    await bnContext.close();

    const frContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      locale: "fr-FR",
      extraHTTPHeaders: secret ? { "x-vercel-protection-bypass": secret } : {},
    });
    await frContext.addInitScript(() => {
      sessionStorage.setItem("chaos-booted", "1");
      try {
        localStorage.setItem("chaos-visitor", "E2E-P6-VISITOR1");
      } catch {
        // Storage can be unavailable on about:blank frames.
      }
    });
    const frPage = await frContext.newPage();
    await frPage.goto("/", { waitUntil: "domcontentloaded" });
    await expect(frPage.locator("html")).toHaveAttribute("lang", "en");
    await expect(frPage.locator("body")).toContainText("Eight games. One group chat.");
    await frContext.close();
  });
});

test.describe("PWA", () => {
  test("manifest, icons, service worker and offline shell are served", async ({
    browser,
    playwright,
  }) => {
    const api = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: apiHeaders(),
    });
    try {
      const manifestRes = await withRetry(() => api.get("/manifest.webmanifest"));
      expect(manifestRes.status()).toBe(200);
      expect(manifestRes.headers()["content-type"]).toContain("manifest+json");
      const manifest = await manifestRes.json();
      expect(manifest.name).toContain("CHAOS CLUB");
      expect(manifest.short_name).toBe("CHAOS CLUB");
      expect(manifest.display).toBe("standalone");
      expect(manifest.start_url).toBe("/");
      expect(manifest.icons).toHaveLength(4);
      const purposes = manifest.icons.map((icon: { purpose: string }) => icon.purpose).sort();
      expect(purposes).toEqual(["any", "any", "maskable", "maskable"]);

      for (const icon of manifest.icons as { src: string; sizes: string }[]) {
        const iconRes = await withRetry(() => api.get(icon.src));
        expect(iconRes.status(), icon.src).toBe(200);
        expect(iconRes.headers()["content-type"], icon.src).toContain("image/png");
        const bytes = await iconRes.body();
        expect(bytes.subarray(0, 8).equals(PNG_MAGIC), `${icon.src} is a PNG`).toBe(true);
        expect(bytes.length, `${icon.src} non-empty`).toBeGreaterThan(500);
      }

      const swRes = await withRetry(() => api.get("/sw.js"));
      expect(swRes.status()).toBe(200);
      expect(swRes.headers()["service-worker-allowed"]).toBe("/");
      const swBody = await swRes.text();
      expect(swBody).toContain("chaos-pwa-");
      expect(swBody).toContain("/offline.html");

      const offlineRes = await withRetry(() => api.get("/offline.html"));
      expect(offlineRes.status()).toBe(200);
      const offlineHtml = await offlineRes.text();
      expect(offlineHtml).toContain("went quiet");
      expect(offlineHtml).not.toContain("<script");

      const context = await newContext(browser, { width: 390, height: 844 });
      const page = await context.newPage();
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
        "href",
        /manifest\.webmanifest/,
      );
      await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
      await expect(page.locator('meta[name="theme-color"]').first()).toHaveAttribute(
        "content",
        "#11111b",
      );
      // The service worker only registers in production builds. Under preview
      // SSO the registration fetch is redirected, so it is only asserted on a
      // local production server.
      const isDev = await page.evaluate(() =>
        [...document.scripts].some((s) => /hmr-client|react-dom-client_development/.test(s.src)),
      );
      if (!isDev && !isRemote) {
        const swState = await page.evaluate(async () => {
          if (!("serviceWorker" in navigator)) return "unsupported";
          const reg = await Promise.race([
            navigator.serviceWorker.ready,
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 15_000)),
          ]);
          return reg ? "ready" : "timeout";
        });
        expect(swState, "service worker active on local production builds").toBe("ready");
      }
      await context.close();
    } finally {
      await api.dispose();
    }
  });
});

test.describe("first-party analytics API", () => {
  test("accepts page views and rejects forged or cross-origin events", async ({ playwright }) => {
    const api = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: apiHeaders(),
    });
    try {
      const accepted = await postJson(api, "/api/events", {
        name: "page_view",
        path: "/games",
        visitorId: "E2E-P6-ANALYTICS-1",
        locale: "bn",
      });
      expect(accepted.status, "valid page_view").toBe(202);

      const crossOrigin = await withRetry(() =>
        api.post("/api/events", {
          headers: { origin: "https://evil.example" },
          data: {
            name: "page_view",
            path: "/",
            visitorId: "E2E-P6-ANALYTICS-1",
          },
        }),
      );
      expect(crossOrigin.status(), "cross-origin rejected").toBe(403);

      for (const forged of ["match_finished", "room_created", "room_started"]) {
        const res = await postJson(api, "/api/events", {
          name: forged,
          path: "/",
          visitorId: "E2E-P6-ANALYTICS-1",
        });
        expect(res.status, `forged ${forged} rejected`).toBe(422);
      }

      const badPath = await postJson(api, "/api/events", {
        name: "page_view",
        path: "games",
        visitorId: "E2E-P6-ANALYTICS-1",
      });
      expect(badPath.status, "relative path rejected").toBe(422);

      const missingVisitor = await postJson(api, "/api/events", {
        name: "page_view",
        path: "/",
      });
      expect(missingVisitor.status, "missing visitor rejected").toBe(422);
    } finally {
      await api.dispose();
    }
  });
});

test.describe("Draw and Guess", () => {
  test("rotating drawer draws, guessers solve and the word is revealed at scoring", async ({
    browser,
  }) => {
    test.setTimeout(180_000);
    const stamp = Date.now().toString().slice(-4);
    const { players, code } = await setupRoom(
      browser,
      [`E2E-P6-DRA-${stamp}`, `E2E-P6-DRB-${stamp}`, `E2E-P6-DRC-${stamp}`],
      ["violet", "coral", "lime"],
      "draw-and-guess",
      4,
    );
    const [host, g1, g2] = players;
    const errors: string[] = [];
    try {
      await snapshot(host.context.request, code);

      await Promise.all(
        players.map(async (player) => {
          errors.push(...trackErrors(player.page));
          await player.page.goto(`/room/${code}`, { waitUntil: "domcontentloaded" });
        }),
      );

      // Host draws round one and is the only one who sees the secret word.
      await host.page.locator("svg.draw-svg--live").waitFor({ state: "visible", timeout: 40_000 });
      const word = (await host.page.locator(".draw-secret-word").textContent())?.trim() ?? "";
      expect(word.length, "drawer sees a secret word").toBeGreaterThan(0);
      await expect(g1.page.getByText(/is drawing/)).toBeVisible({ timeout: 20_000 });
      const guesserText = await g1.page.locator("body").innerText();
      expect(guesserText.toLowerCase()).not.toContain(word.toLowerCase());

      // Two strokes with different colour and width.
      await host.page.getByRole("button", { name: "Red" }).click();
      const box = await host.page.locator("svg.draw-svg--live").boundingBox();
      expect(box, "canvas box").toBeTruthy();
      if (!box) throw new Error("canvas missing");
      const pt = (fx: number, fy: number): [number, number] => [
        box.x + box.width * fx,
        box.y + box.height * fy,
      ];
      await host.page.mouse.move(...pt(0.2, 0.25));
      await host.page.mouse.down();
      for (const [fx, fy] of [
        [0.35, 0.55],
        [0.5, 0.3],
        [0.7, 0.6],
        [0.82, 0.35],
      ]) {
        await host.page.mouse.move(...pt(fx, fy), { steps: 6 });
      }
      await host.page.mouse.up();
      await host.page.getByRole("button", { name: "Blue" }).click();
      await host.page.getByRole("button", { name: "Thick" }).click();
      await host.page.mouse.move(...pt(0.25, 0.78));
      await host.page.mouse.down();
      await host.page.mouse.move(...pt(0.5, 0.68), { steps: 6 });
      await host.page.mouse.move(...pt(0.8, 0.8), { steps: 6 });
      await host.page.mouse.up();
      const shapes = await host.page
        .locator("svg.draw-svg--live polyline, svg.draw-svg--live circle")
        .count();
      expect(shapes, "canvas captured strokes").toBeGreaterThanOrEqual(2);

      await host.page.getByRole("button", { name: /Send drawing/i }).click();
      await g1.page.locator("#draw-guess-input").waitFor({ state: "visible", timeout: 30_000 });
      await g2.page.locator("#draw-guess-input").waitFor({ state: "visible", timeout: 30_000 });
      const revealShapes = await g1.page
        .locator(".draw-reveal-grid svg.draw-svg polyline, .draw-reveal-grid svg.draw-svg circle")
        .count();
      expect(revealShapes, "guessers see the drawing").toBeGreaterThanOrEqual(2);
      expect(await g1.page.locator(".draw-side .draw-word").count()).toBe(0);

      await g1.page.locator("#draw-guess-input").fill("totally wrong guess");
      await g1.page.getByRole("button", { name: /^Guess$/ }).click();
      await expect(g1.page.getByText("totally wrong guess")).toBeVisible({ timeout: 15_000 });

      const normalized = `  ${word.toUpperCase().replace(/\s+/g, "  ")}! `;
      await g1.page.locator("#draw-guess-input").fill(normalized);
      await g1.page.getByRole("button", { name: /^Guess$/ }).click();
      await expect(g1.page.getByText("You got it!")).toBeVisible({ timeout: 15_000 });
      await expect(host.page.getByText("totally wrong guess").first()).toBeVisible({
        timeout: 15_000,
      });

      // Second solver triggers early scoring and the word is revealed.
      await g2.page.locator("#draw-guess-input").fill(word);
      await g2.page.getByRole("button", { name: /^Guess$/ }).click();
      await expect(host.page.getByText(/It was/i).first()).toBeVisible({ timeout: 30_000 });
      expect(await host.page.locator(".draw-feed-item.is-correct").count()).toBe(2);
      expect((await g2.page.locator("body").textContent())?.toLowerCase()).toContain(
        word.toLowerCase(),
      );

      expect(errors, `errors: ${errors.join(" | ")}`).toHaveLength(0);
    } finally {
      await teardown(players, code);
    }
  });
});

test.describe("Chaos Roulette", () => {
  const MODE_NAMES: Record<string, string> = {
    "would-you-rather": "Would You Rather",
    "hot-takes": "Hot Takes",
    superlatives: "Superlatives",
    "rapid-fire-trivia": "Rapid Fire Trivia",
  };
  const REVEAL_EYEBROW: Record<string, string> = {
    "would-you-rather": "THE ROOM SPLIT",
    "hot-takes": "THE ROOM SPLIT",
    superlatives: "AND THE AWARD GOES TO",
    "rapid-fire-trivia": "THE ANSWER",
  };

  test("the wheel spins mixed modes, never repeats back-to-back, and scores each one", async ({
    browser,
  }) => {
    test.setTimeout(240_000);
    const stamp = Date.now().toString().slice(-4);
    const { players, code } = await setupRoom(
      browser,
      [`E2E-P6-RUA-${stamp}`, `E2E-P6-RUB-${stamp}`, `E2E-P6-RUC-${stamp}`],
      ["violet", "coral", "lime"],
      "chaos-roulette",
      4,
    );
    const [host, g1, g2] = players;
    const errors: string[] = [];

    async function waitForRound(roundNo: number) {
      await expect(async () => {
        const snap = await snapshot(host.context.request, code);
        expect(snap.room.currentRound).toBe(roundNo);
        expect(snap.room.status).toBe("ROUND_SUBMISSION");
      }).toPass({ timeout: 60_000 });
      const snap = await snapshot(host.context.request, code);
      return snap as {
        round: {
          engine: string;
          sourceSlug: string;
          publicPayload: Record<string, unknown>;
        };
      };
    }

    async function playRound(roundNo: number) {
      const snap = await waitForRound(roundNo);
      const source = snap.round.sourceSlug;
      const modeName = MODE_NAMES[source];
      expect(modeName, `known roulette mode (${source})`).toBeTruthy();

      await host.page.locator(".roulette-banner:not(.roulette-banner--compact)").waitFor({
        state: "visible",
        timeout: 45_000,
      });
      await expect(host.page.locator(".roulette-banner").first()).toContainText(modeName);

      let payload: Record<string, unknown>;
      if (snap.round.engine === "binary-vote") {
        await host.page.locator(".wyr-option").first().waitFor({ state: "visible", timeout: 15_000 });
        await host.page.locator(".wyr-option").first().click();
        await host.page.getByRole("button", { name: /^Lock in$/ }).click();
        await g1.page.locator(".wyr-option").last().click();
        await g1.page.getByRole("button", { name: /^Lock in$/ }).click();
        payload = { choice: "A" };
      } else if (snap.round.engine === "player-vote") {
        await host.page.locator(".mlt-player").first().waitFor({ state: "visible", timeout: 15_000 });
        await host.page.locator(".mlt-player").first().click();
        await host.page.getByRole("button", { name: /^Lock in$/ }).click();
        await g1.page.locator(".mlt-player").last().click();
        await g1.page.getByRole("button", { name: /^Lock in$/ }).click();
        payload = { targetGuestId: host.guestId };
      } else if (snap.round.engine === "trivia") {
        await host.page.locator(".trivia-choice").first().waitFor({ state: "visible", timeout: 15_000 });
        await host.page.locator(".trivia-choice").first().click();
        await host.page.getByRole("button", { name: /^Lock in$/ }).click();
        await g1.page.locator(".trivia-choice").last().click();
        await g1.page.getByRole("button", { name: /^Lock in$/ }).click();
        payload = { choiceIndex: 0 };
      } else {
        throw new Error(`unexpected engine ${snap.round.engine}`);
      }

      await host.page.locator(".play-locked").waitFor({ state: "visible", timeout: 15_000 });
      const submitted = await postJson(g2.context.request, `/api/rooms/${code}/submissions`, payload);
      expect(submitted.status, `round ${roundNo} third player submits`).toBe(200);

      await host.page.locator(".roulette-banner--compact").waitFor({ state: "visible", timeout: 30_000 });
      await expect(host.page.getByText(REVEAL_EYEBROW[source]).first()).toBeVisible({
        timeout: 20_000,
      });
      await expect(g2.page.locator(".roulette-banner--compact")).toContainText(modeName);

      await expect(host.page.getByText(new RegExp(`ROUND ${roundNo} SCORES`, "i"))).toBeVisible({
        timeout: 45_000,
      });
      return source;
    }

    try {
      await Promise.all(
        players.map(async (player) => {
          errors.push(...trackErrors(player.page));
          await player.page.goto(`/room/${code}`, { waitUntil: "domcontentloaded" });
        }),
      );

      const first = await playRound(1);
      const second = await playRound(2);
      expect(second, "no back-to-back repeat").not.toBe(first);

      expect(errors, `errors: ${errors.join(" | ")}`).toHaveLength(0);
    } finally {
      await teardown(players, code);
    }
  });
});
