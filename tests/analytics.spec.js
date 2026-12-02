import { test, expect } from "./fixtures.js";

test("one Analytics instance survives public SPA navigation and admin transitions", async ({ page }) => {
  await page.route("https://va.vercel-scripts.com/**", route => route.fulfill({ body: "", contentType: "application/javascript" }));
  const errors = [];
  page.on("pageerror", error => errors.push(error.name));
  await page.goto("/volleyball");
  await expect(page.locator(".standings").first()).toBeVisible();
  await expect(page.locator('script[src*="vercel-scripts"]')).toHaveCount(1);
  await page.evaluate(() => { window.analyticsNavigationMarker = true; });
  await page.locator('.public-nav a[href="/volleyball/groups"]').click();
  await expect(page).toHaveURL(/\/volleyball\/groups$/);
  await page.locator('.sport-selector a[href="/dodgeball/groups"]').click();
  await expect(page).toHaveURL(/\/dodgeball\/groups$/);
  expect(await page.evaluate(() => window.analyticsNavigationMarker)).toBe(true);
  await expect(page.locator('script[src*="vercel-scripts"]')).toHaveCount(1);
  await page.goto("/admin");
  await expect(page.locator(".login-panel")).toBeVisible();
  expect(await page.evaluate(() => {
    const filter = window.vaq.filter(([name]) => name === "beforeSend").at(-1)[1];
    return ["/admin", "/admin/volleyball", "/admin/dodgeball/matches"].every(path =>
      filter({ type: "pageview", url: location.origin + path }) === null);
  })).toBe(true);
  await page.locator('.admin-link').click();
  await expect(page).toHaveURL(/\/volleyball$/);
  await expect(page.locator(".standings").first()).toBeVisible();
  expect(errors).toEqual([]);
});
