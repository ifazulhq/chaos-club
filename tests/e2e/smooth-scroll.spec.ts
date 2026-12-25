import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("chaos-booted", "1");
  });
});

test("desktop home gets Lenis smooth scroll and wheel scrolling works", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.classList.contains("lenis")))
    .toBe(true);

  await page.mouse.move(720, 450);
  await page.mouse.wheel(0, 900);
  await expect
    .poll(() => page.evaluate(() => window.scrollY), { timeout: 4000 })
    .toBeGreaterThan(100);
});

test("touch devices keep native scroll with no Lenis", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  await context.addInitScript(() => {
    sessionStorage.setItem("chaos-booted", "1");
  });
  const page = await context.newPage();
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(800);
  expect(
    await page.evaluate(() => document.documentElement.classList.contains("lenis")),
  ).toBe(false);
  await context.close();
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("skips Lenis entirely", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);
    expect(
      await page.evaluate(() => document.documentElement.classList.contains("lenis")),
    ).toBe(false);
  });
});