import { expect, test } from "@playwright/test";

type LayoutShiftEntry = PerformanceEntry & { hadRecentInput: boolean; value: number };

test("boot loader plays once per session and gates the hero entrance", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto("/", { waitUntil: "domcontentloaded" });
  const loader = page.locator(".boot-loader");
  await expect(loader).toBeVisible();
  await expect(page.locator(".boot-terminal")).toContainText(/LOADING CHAOS\.\.\. \d+%/);

  const hiddenTransform = await page
    .locator(".hero-word")
    .first()
    .evaluate((el) => getComputedStyle(el).transform);
  expect(hiddenTransform).not.toBe("none");

  const press = page.getByRole("button", { name: "PRESS START" });
  await expect(press).toBeVisible({ timeout: 6000 });
  await press.click();
  await expect(loader).toHaveCount(0, { timeout: 5000 });

  await expect
    .poll(() =>
      page.locator(".hero-word").first().evaluate((el) => getComputedStyle(el).transform),
    )
    .toBe("none");

  expect(
    await page.evaluate(() => sessionStorage.getItem("chaos-booted")),
  ).toBe("1");
  expect(await page.evaluate(() => document.documentElement.dataset.booted)).toBe("1");

  await page.reload({ waitUntil: "domcontentloaded" });
  expect(await page.evaluate(() => document.documentElement.dataset.booted)).toBe("1");
  await expect(page.locator(".boot-loader")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("join gets a mini boot that exits without a tap", async ({ page }) => {
  await page.goto("/join", { waitUntil: "domcontentloaded" });
  const loader = page.locator(".boot-loader--mini");
  await expect(loader).toBeVisible();
  await expect(page.locator("body > .boot-loader--mini")).toHaveCount(1);
  const boxes = await page.evaluate(() => {
    const loader = document.querySelector(".boot-loader--mini")?.getBoundingClientRect();
    const word = document.querySelector(".boot-wordmark")?.getBoundingClientRect();
    return {
      loaderHeight: loader?.height ?? 0,
      viewport: window.innerHeight,
      wordTop: word?.top ?? -1,
      wordBottom: word?.bottom ?? -1,
    };
  });
  expect(boxes.loaderHeight, "loader stays viewport-sized").toBeLessThanOrEqual(
    boxes.viewport + 1,
  );
  expect(boxes.wordTop, "mini wordmark sits inside the viewport").toBeGreaterThan(0);
  expect(boxes.wordBottom).toBeLessThan(boxes.viewport);
  await expect(page.getByRole("button", { name: "PRESS START" })).toHaveCount(0);
  await expect(loader).toHaveCount(0, { timeout: 4000 });
  await expect(page.locator(".app-code-input")).toBeVisible();
});

test("reduced motion boot exits with a fade and no errors", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".boot-loader")).toBeVisible();
  await page.getByRole("button", { name: "PRESS START" }).click();
  await expect(page.locator(".boot-loader")).toHaveCount(0, { timeout: 5000 });
  await expect(page.locator("h1")).toBeVisible();
  expect(errors).toEqual([]);
  await context.close();
});

test("warmup ping answers with json", async ({ request }) => {
  const response = await request.get("/api/warmup");
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(typeof body.ok).toBe("boolean");
});

test("home meets the LCP and CLS budget with the boot loader", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "PRESS START" }).click();
  await expect(page.locator(".boot-loader")).toHaveCount(0, { timeout: 5000 });
  await page.waitForTimeout(1200);

  const metrics = await page.evaluate(() => {
    const lcpEntries = performance.getEntriesByType("largest-contentful-paint");
    const lcp = lcpEntries[lcpEntries.length - 1];
    const cls = performance
      .getEntriesByType("layout-shift")
      .reduce((sum, entry) => {
        const shift = entry as LayoutShiftEntry;
        return sum + (shift.hadRecentInput ? 0 : shift.value);
      }, 0);
    return { lcp: lcp ? lcp.startTime : 0, cls };
  });
  expect(metrics.lcp, `LCP ${metrics.lcp}ms`).toBeLessThan(2500);
  expect(metrics.cls, `CLS ${metrics.cls}`).toBeLessThan(0.1);
});