import { mkdirSync } from "node:fs";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

const SHOT_DIR = path.join(process.cwd(), "docs", "screenshots", "trail-landing");

const BREAKPOINTS = [
  { width: 360, height: 780 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
] as const;

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("chaos-booted", "1");
  });
});

async function boxOf(page: Page, selector: string) {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`No bounding box for ${selector}`);
  return box;
}

async function sweepOpenField(page: Page, iterations: number, stepMs: number) {
  const field = await boxOf(page, ".arcade-open-field");
  const xFractions = [0.16, 0.42, 0.68, 0.86, 0.64, 0.38, 0.16];
  const yFractions = [0.3, 0.66, 0.36, 0.64, 0.3, 0.66, 0.4];

  for (let i = 0; i < iterations; i += 1) {
    const x = field.x + field.width * xFractions[i % xFractions.length];
    const y = field.y + field.height * yFractions[i % yFractions.length];
    await page.mouse.move(x, y, { steps: 4 });
    await page.waitForTimeout(stepMs);
  }
}

test.describe("arcade trail landing", () => {
  test("renders without overflow at every breakpoint and captures screenshots", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors = trackErrors(page);
    mkdirSync(SHOT_DIR, { recursive: true });

    for (const { width, height } of BREAKPOINTS) {
      await page.setViewportSize({ width, height });
      await page.goto("/arcade", { waitUntil: "domcontentloaded" });
      await expect(
        page.getByRole("heading", { level: 1, name: /your squad\. your arena\. your chaos\./i }),
      ).toBeVisible();
      await expect(page.locator(".arcade-stage")).toBeVisible();
      await page.waitForTimeout(1_300);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(1);

      await page.screenshot({
        path: path.join(SHOT_DIR, `arcade-${width}.png`),
      });
      if (width === 390) {
        await page.screenshot({
          path: path.join(SHOT_DIR, "arcade-390-full.png"),
          fullPage: true,
        });
      }
    }

    expect(errors).toEqual([]);
  });

  test("cursor trail spawns gaming doodles, respects limits and safe zones, then fades", async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/arcade", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".arcade-open-field")).toBeVisible();
    await page.waitForTimeout(1_300);

    await sweepOpenField(page, 26, 70);

    const cards = page.locator(".trail-layer .trail-card");
    await expect(cards.first()).toBeVisible();
    const snapshot = await page.evaluate(() => {
      const stage = document.querySelector(".arcade-stage")?.getBoundingClientRect();
      const safes = Array.from(
        document.querySelectorAll(".arcade-stage [data-trail-safe]"),
      ).map((node) => node.getBoundingClientRect());
      const cardData = Array.from(
        document.querySelectorAll(".trail-layer .trail-card"),
      ).map((node) => {
        const rect = node.getBoundingClientRect();
        const img = node.querySelector("img");
        return {
          opacity: Number(getComputedStyle(node).opacity),
          rect: {
            left: rect.left,
            top: rect.top,
            right: rect.right,
            bottom: rect.bottom,
          },
          tone: ["violet", "coral", "lime"].some((tone) =>
            node.classList.contains(`tone-${tone}`),
          ),
          src: img?.getAttribute("src") ?? "",
          sized: Math.round(rect.width) > 80 && Math.round(rect.height) > 100,
        };
      });
      return {
        stage: stage
          ? { left: stage.left, top: stage.top, right: stage.right, bottom: stage.bottom }
          : null,
        safes: safes.map((s) => ({
          left: s.left,
          top: s.top,
          right: s.right,
          bottom: s.bottom,
        })),
        cards: cardData,
        onScreen: cardData.filter((card) => card.opacity > 0.5),
      };
    });

    // Cards that drop out of the active set stay mounted only while they fade.
    expect(snapshot.onScreen.length).toBeGreaterThan(0);
    expect(snapshot.onScreen.length).toBeLessThanOrEqual(5);
    expect(snapshot.cards.length).toBeLessThanOrEqual(10);

    for (const card of snapshot.onScreen) {
      expect(card.tone, "every card carries a doodle tone").toBe(true);
      expect(card.src).toMatch(/^\/gaming-doodles\/\d{2}-[\w-]+\.svg$/);
      expect(card.sized, "cards share a consistent size").toBe(true);
      const stage = snapshot.stage;
      expect(stage).not.toBeNull();
      if (!stage) continue;
      expect(card.rect.left).toBeGreaterThanOrEqual(stage.left - 1);
      expect(card.rect.right).toBeLessThanOrEqual(stage.right + 1);
      expect(card.rect.top).toBeGreaterThanOrEqual(stage.top - 1);
      expect(card.rect.bottom).toBeLessThanOrEqual(stage.bottom + 1);
      const overlapsSafe = snapshot.safes.some(
        (safe) =>
          card.rect.left < safe.right &&
          card.rect.right > safe.left &&
          card.rect.top < safe.bottom &&
          card.rect.bottom > safe.top,
      );
      expect(overlapsSafe, "trail cards never cover protected copy or controls").toBe(false);
    }

    await expect(cards).toHaveCount(0, { timeout: 4_000 });

    const pauseButton = page.getByRole("button", { name: "Pause gaming trail" });
    await pauseButton.click();
    await expect(page.locator(".arcade-hud-status .arcade-status-phrase")).toContainText(
      /trail paused/i,
    );
    await sweepOpenField(page, 8, 90);
    await expect(cards).toHaveCount(0);

    await page.getByRole("button", { name: "Resume gaming trail" }).click();
    await sweepOpenField(page, 10, 80);
    await expect(cards.first()).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("narrow desktops preview on click and wide touch screens preview on tap", async ({
    browser,
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto("/arcade", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".arcade-hero .hero-word").last()).toHaveCSS("transform", "none");
    await expect(page.locator(".arcade-touch-stage")).toBeVisible();
    await page
      .locator(".arcade-touch-stage")
      .click({ position: { x: 200, y: 140 } });
    const cards = page.locator(".trail-layer .trail-card");
    await expect(cards).toHaveCount(1);
    await expect(cards).toHaveCount(0, { timeout: 4_000 });

    const context = await browser.newContext({
      viewport: { width: 1180, height: 820 },
      hasTouch: true,
      isMobile: true,
    });
    await context.addInitScript(() => {
      sessionStorage.setItem("chaos-booted", "1");
    });
    const touchPage = await context.newPage();
    const errors = trackErrors(touchPage);
    await touchPage.goto("/arcade", { waitUntil: "domcontentloaded" });
    await expect(touchPage.locator(".arcade-hero .hero-word").last()).toHaveCSS("transform", "none");
    await expect(touchPage.locator(".arcade-touch-stage")).toBeHidden();
    await expect(
      touchPage.locator(".arcade-open-field .arcade-reticle-core"),
    ).toContainText(/tap the arena/i);

    const stage = await boxOf(touchPage, ".arcade-stage");
    await touchPage.touchscreen.tap(
      stage.x + stage.width * 0.72,
      stage.y + stage.height * 0.45,
    );
    const touchCards = touchPage.locator(".trail-layer .trail-card");
    await expect(touchCards).toHaveCount(1);
    await expect(touchCards.first()).toHaveClass(/trail-card--mobile/);
    await expect(touchCards).toHaveCount(0, { timeout: 4_000 });

    expect(errors).toEqual([]);
    await context.close();
  });

  test("touch devices get tap previews with bursts and a finger-drag trail", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true,
    });
    await context.addInitScript(() => {
      sessionStorage.setItem("chaos-booted", "1");
    });
    const page = await context.newPage();
    const errors = trackErrors(page);

    await page.goto("/arcade", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".arcade-hero .hero-word").last()).toHaveCSS("transform", "none");
    await expect(page.locator(".arcade-hud-status")).toContainText(/tap or drag/i);
    await expect(page.locator(".arcade-touch-stage")).toBeVisible();
    await expect(page.locator(".arcade-open-field")).toBeHidden();

    const touchStage = page.locator(".arcade-touch-stage");
    await touchStage.tap({ position: { x: 170, y: 110 } });

    const cards = page.locator(".trail-layer .trail-card");
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toHaveClass(/trail-card--mobile/);
    const size = await cards.first().boundingBox();
    expect(size?.width ?? 0).toBeLessThanOrEqual(160);
    expect(size?.height ?? 0).toBeLessThanOrEqual(200);

    const bursts = page.locator(".trail-layer .trail-burst");
    await expect(bursts).toHaveCount(1);
    await expect(bursts).toHaveCount(0, { timeout: 2_000 });

    await touchStage.tap({ position: { x: 90, y: 130 } });
    await page.waitForTimeout(500);
    await expect(cards).toHaveCount(1);

    const cdp = await context.newCDPSession(page);
    const zone = await touchStage.boundingBox();
    if (!zone) throw new Error("No touch zone bounding box");
    const startX = zone.x + 50;
    const startY = zone.y + zone.height / 2;
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: startX, y: startY }],
    });
    for (let step = 1; step <= 6; step += 1) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: startX + step * 38, y: startY }],
      });
      await page.waitForTimeout(70);
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

    const dragCount = await cards.count();
    expect(dragCount, "drag spawns a trail, not a single preview").toBeGreaterThanOrEqual(2);
    expect(dragCount).toBeLessThanOrEqual(6);
    await expect(page.locator(".trail-layer .trail-card--mobile")).toHaveCount(dragCount);

    await page.waitForTimeout(600);
    expect(await cards.count(), "drag trail respects the 3-card touch limit").toBeLessThanOrEqual(3);

    await expect(cards).toHaveCount(0, { timeout: 4_000 });
    expect(errors).toEqual([]);

    await context.close();
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("shows a static gallery with no animated trail", async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/arcade", { waitUntil: "domcontentloaded" });

    await expect(page.locator(".arcade-open-field .arcade-static-spotlight")).toBeVisible();
    await expect(page.locator(".trail-layer")).toHaveCount(0);
    await expect(page.locator(".arcade-hud-status .arcade-status-phrase")).toContainText(
      /reduced motion/i,
    );
    await expect(page.getByRole("button", { name: /gaming trail/i })).toHaveCount(0);

    await page.locator(".arcade-reel-item").nth(5).click();
    await expect(page.locator(".arcade-hud-active")).toContainText("06");
    await expect(page.locator(".trail-layer .trail-card")).toHaveCount(0);

    expect(errors).toEqual([]);
  });
});

test.describe("home landing", () => {
  test("stays editorial and links to the separate arcade trail", async ({ page }) => {
    const errors = trackErrors(page);
    mkdirSync(SHOT_DIR, { recursive: true });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /your friends\. your rules\. your chaos\./i,
      }),
    ).toBeVisible();
    await expect(page.locator(".arcade-stage")).toHaveCount(0);
    await page.waitForTimeout(1_300);
    await page.screenshot({ path: path.join(SHOT_DIR, "home-1440.png") });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1_300);
    await page.screenshot({ path: path.join(SHOT_DIR, "home-390.png") });

    await page.setViewportSize({ width: 1440, height: 900 });
    const arcadeLink = page.getByRole("link", {
      name: /sweep the gaming arcade trail/i,
    });
    await expect(arcadeLink).toBeVisible();
    await arcadeLink.click();
    await page.waitForURL("**/arcade");
    await expect(page.locator(".arcade-stage")).toBeVisible();

    expect(errors).toEqual([]);
  });
});
