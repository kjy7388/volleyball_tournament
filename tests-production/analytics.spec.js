import { readFileSync } from "node:fs";
import { smoke, open, check, hash } from "./readOnly.js";

smoke("Analytics public SPA events, admin exclusion and preserved data", async ({ page, audit }) => {
  const sent = [];
  const accepted = [];
  page.on("request", request => {
    if (new URL(request.url()).pathname === "/_vercel/insights/view") {
      const body = request.postDataJSON();
      sent.push(new URL(body.o).pathname);
    }
  });
  page.on("response", response => {
    if (new URL(response.url()).pathname === "/_vercel/insights/view")
      accepted.push(response.status());
  });
  await open(page, audit, "/volleyball", ".standings");
  const script = page.locator('script[src*="/_vercel/insights/script.js"]');
  check(await script.count() === 1, "Analytics script must be inserted once");
  await page.waitForFunction(() => typeof window.va === "function");
  await page.waitForTimeout(1500);
  check(sent.includes("/volleyball"), "Public Analytics event not observed; check Dashboard Enable and script response");
  const before = {};
  for (const sport of ["volleyball", "dodgeball"]) {
    const result = await audit.api(`/rest/v1/rpc/get_public_tournament?p_id=${sport}-cup`);
    check(result.status === 200, "Public snapshot unavailable");
    before[sport] = hash(result.data);
  }
  if (process.env.ANALYTICS_BASELINE) {
    const baseline = JSON.parse(readFileSync(process.env.ANALYTICS_BASELINE, "utf8"));
    for (const sport of ["volleyball", "dodgeball"])
      check(before[sport] === baseline.tournaments.find(t => t.id === `${sport}-cup`).hash, "Pre/post deployment data differs");
  }
  await page.evaluate(() => { window.analyticsNavigationMarker = true; });
  await page.locator('.public-nav a[href="/volleyball/groups"]').click();
  await page.waitForURL("**/volleyball/groups");
  await page.locator('.sport-selector a[href="/dodgeball/groups"]').click();
  await page.waitForURL("**/dodgeball/groups");
  await page.waitForLoadState("networkidle");
  check(await page.evaluate(() => window.analyticsNavigationMarker), "Expected SPA navigation");
  check(sent.includes("/volleyball/groups") && sent.includes("/dodgeball/groups"), "SPA page view missing");
  await page.setViewportSize({ width: 375, height: 812 });
  await open(page, audit, "/dodgeball", ".standings");
  for (const path of ["/admin", "/admin/dodgeball/matches"]) {
    const count = sent.length;
    await open(page, audit, path, ".login-panel");
    await page.waitForTimeout(500);
    check(sent.length === count, "Admin navigation sent Analytics event");
  }
  await page.locator(".admin-link").click();
  await page.waitForLoadState("networkidle");
  check(sent.at(-1) === "/dodgeball", "Admin to public page must resume tracking");
  check(sent.every(path => !path.startsWith("/admin")), "Admin event leaked");
  check(accepted.length === sent.length && accepted.every(status => status >= 200 && status < 300), "Analytics collection endpoint did not accept all views");
  for (const sport of ["volleyball", "dodgeball"]) {
    const result = await audit.api(`/rest/v1/rpc/get_public_tournament?p_id=${sport}-cup`);
    check(hash(result.data) === before[sport], "Tournament data changed during observation");
  }
  audit.report.analytics = { paths: sent, acceptedStatuses: accepted };
});
