import { mkdirSync } from "node:fs";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

const SHOT_DIR = path.join(process.cwd(), "docs", "screenshots", "phase-3");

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

async function overflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

// Scroll-reveal cards start at opacity 0 until they enter the viewport, so walk
// the whole page once to trigger every IntersectionObserver before capturing.
async function revealAll(page: Page) {
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.6;
    for (let y = 0; y <= document.body.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: "instant" });
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
    (document.activeElement as HTMLElement | null)?.blur();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.waitForTimeout(900);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("chaos-booted", "1");
  });
});

test("games library lists all eight registry games at every breakpoint", async ({ page }) => {
  test.setTimeout(90_000);
  const errors = trackErrors(page);
  mkdirSync(SHOT_DIR, { recursive: true });

  for (const { width, height } of BREAKPOINTS) {
    await page.setViewportSize({ width, height });
    await page.goto("/games", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".app-game-card")).toHaveCount(8);
    for (const name of ["Hot Takes", "Superlatives", "Draw and Guess", "Chaos Roulette"]) {
      await expect(page.getByRole("heading", { level: 3, name, exact: true })).toBeVisible();
    }
    await revealAll(page);
    expect(await overflow(page), `horizontal overflow at ${width}px`).toBeLessThanOrEqual(1);
    await page.screenshot({ path: path.join(SHOT_DIR, `games-${width}.png`), fullPage: true });
  }

  expect(errors).toEqual([]);
});

test("landing showcase renders the eight-game lineup at every breakpoint", async ({ page }) => {
  test.setTimeout(90_000);
  const errors = trackErrors(page);
  mkdirSync(SHOT_DIR, { recursive: true });

  for (const { width, height } of BREAKPOINTS) {
    await page.setViewportSize({ width, height });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.addStyleTag({ content: ".nav-shell{visibility:hidden}" });
    const showcase = page.locator("#games");
    await expect(showcase.locator(".game-card")).toHaveCount(8);
    await revealAll(page);
    expect(await overflow(page), `horizontal overflow at ${width}px`).toBeLessThanOrEqual(1);
    await showcase.screenshot({ path: path.join(SHOT_DIR, `showcase-${width}.png`) });
  }

  expect(errors).toEqual([]);
});

test("new game detail pages render their registry metadata", async ({ page }) => {
  test.setTimeout(60_000);
  const errors = trackErrors(page);
  mkdirSync(SHOT_DIR, { recursive: true });

  for (const slug of ["hot-takes", "superlatives"]) {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.goto(`/games/${slug}`, { waitUntil: "domcontentloaded" });
      await expect(page.locator(".app-detail-page")).toBeVisible();
      await expect(page.locator("h1.app-page-title")).toBeVisible();
      await revealAll(page);
      expect(await overflow(page), `horizontal overflow at ${width}px`).toBeLessThanOrEqual(1);
      await page.screenshot({
        path: path.join(SHOT_DIR, `detail-${slug}-${width}.png`),
        fullPage: true,
      });
    }
  }

  expect(errors).toEqual([]);
});