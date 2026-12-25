import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("chaos-booted", "1");
  });
});

test("desktop hero renders an animated flow field over the static gradient", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const canvas = page.locator("canvas.hero-flowfield");
  await expect(canvas).toHaveCount(1);
  await page.waitForTimeout(1_600);

  const painted = await canvas.evaluate((node) => {
    const el = node as HTMLCanvasElement;
    const ctx = el.getContext("2d");
    if (!ctx || el.width === 0) return 0;
    const data = ctx.getImageData(0, 0, el.width, el.height).data;
    let count = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] > 0) count += 1;
    }
    return count;
  });
  expect(painted, "flow field paints visible strokes").toBeGreaterThan(200);
});

test("touch devices keep the static gradient with no canvas", async ({ browser }) => {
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
  await expect(page.locator("canvas.hero-flowfield")).toHaveCount(0);
  await context.close();
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("skips the flow field", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-booted", "1");
    await expect(page.locator("canvas.hero-flowfield")).toHaveCount(0);
  });
});