import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("chaos-booted", "1");
  });
});

test("desktop cursor ring shows contextual labels", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".cursor-ring")).toHaveCount(1);

  await page.getByRole("link", { name: /create a room/i }).first().hover();
  await expect(page.locator(".cursor-label")).toHaveText("PLAY");

  await page
    .getByRole("link", { name: /sweep the gaming arcade trail/i })
    .hover();
  await expect(page.locator(".cursor-label")).toHaveText("OPEN");

  await page.locator("button:visible").first().hover();
  await expect(page.locator(".cursor-label")).toHaveText("TAP");

  await page.locator("main p").first().hover();
  await expect(page.locator(".cursor-label")).toHaveCount(0);
});

test("touch devices get no cursor ring", async ({ browser }) => {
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
  await expect(page.locator("html")).toHaveAttribute("data-booted", "1");
  await expect(page.locator(".cursor-ring")).toHaveCount(0);
  await context.close();
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("skips the cursor ring", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-booted", "1");
    await expect(page.locator(".cursor-ring")).toHaveCount(0);
  });
});