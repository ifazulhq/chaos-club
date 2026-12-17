import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("chaos-booted", "1");
  });
});

test("home renders brand fonts, grain overlay and real invite host", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/");
  await expect(page.locator(".grain-overlay")).toBeAttached();

  const displayFont = await page
    .locator("h1")
    .first()
    .evaluate((el) => getComputedStyle(el).fontFamily);
  expect(displayFont).toContain("Bricolage");

  const inviteLink = page.locator(".invite-link");
  await expect(inviteLink).toContainText("/join");
  await expect(inviteLink).not.toContainText("chaos.club");

  const codeFont = await page
    .locator(".invite-code")
    .evaluate((el) => getComputedStyle(el).fontFamily);
  expect(codeFont).toContain("JetBrains");

  expect(errors).toEqual([]);
});

test("join code input uses the mono token", async ({ page }) => {
  await page.goto("/join");
  const font = await page
    .locator(".app-code-input")
    .evaluate((el) => getComputedStyle(el).fontFamily);
  expect(font).toContain("JetBrains");
});

test("sitemap and robots are served from the configured site url", async ({ request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const sitemapBody = await sitemap.text();
  expect(sitemapBody).toContain("chaos-club-blue.vercel.app");
  expect(sitemapBody).toContain("/games/would-you-rather");

  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  const robotsBody = await robots.text();
  expect(robotsBody).toContain("Disallow: /room/");
  expect(robotsBody).toContain("Sitemap: https://chaos-club-blue.vercel.app/sitemap.xml");
});

test("generated share images respond with png", async ({ request }) => {
  for (const route of ["/opengraph-image", "/twitter-image"]) {
    const response = await request.get(route);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
  }
});

test("home and join stay inside the viewport at 360px", async ({ browser }) => {
  for (const route of ["/", "/join"]) {
    const context = await browser.newContext({ viewport: { width: 360, height: 740 } });
    await context.addInitScript(() => {
      sessionStorage.setItem("chaos-booted", "1");
    });
    const page = await context.newPage();
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(800);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, `${route} horizontal overflow`).toBeLessThanOrEqual(0);
    await context.close();
  }
});