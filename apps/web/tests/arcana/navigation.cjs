// Run against the local web build with ARCANA_URL. No real account needed.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const origin = process.env.ARCANA_URL || "http://127.0.0.1:3627";

async function check(browser, edition) {
  const page = await browser.newPage({ viewport: { width: 393, height: 860 }, hasTouch: true, isMobile: true });
  await page.addInitScript(() => localStorage.setItem("gildra-consent", "declined"));
  await page.route("**/api/auth/status", r => r.fulfill({ json: { connected: true, owner: "fixture" } }));
  await page.route("**/api/wow/workspace**", r => r.fulfill({ json: { documents: [] } }));
  await page.goto(origin + "/ru/account/" + edition, { waitUntil: "domcontentloaded" });
  const nav = page.getByRole("navigation", { name: "My Arcana" });
  const link = id => nav.locator('a[href="#' + id + '"]');
  await nav.waitFor();
  await page.evaluate(() => document.fonts.ready);
  const checkSelection = async id => {
    await nav.locator('a[aria-current][href="#' + id + '"]').waitFor();
    const delta = await nav.evaluate(async el => {
      const marker = el.querySelector("[data-marker]");
      await Promise.allSettled(marker.getAnimations().map(animation => animation.finished));
      const a = marker.getBoundingClientRect();
      const b = el.querySelector("[aria-current]").getBoundingClientRect();
      return Math.max(...["x", "y", "width", "height"].map(key => Math.abs(a[key] - b[key])));
    });
    assert.ok(delta < 1, edition + " " + id + " marker offset: " + delta);
  };
  await checkSelection("overview");
  const top = (await nav.boundingBox()).y;
  await link("history").tap();
  await checkSelection("history");
  assert.ok(Math.abs((await nav.boundingBox()).y - top) < 1, "First visit shifted the menu");
  await link("gear").focus();
  await checkSelection("history");
  for (const id of ["alts", "builds", "weekly", "settings"]) await link(id).tap();
  await checkSelection("settings");
  await page.goBack();
  await checkSelection("weekly");
  await page.setViewportSize({ width: 320, height: 720 });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await checkSelection("weekly");
  await page.setViewportSize({ width: 1440, height: 900 });
  await link("gear").hover();
  await checkSelection("weekly");
  await page.setViewportSize({ width: 393, height: 860 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await link("favorites").tap();
  await checkSelection("favorites");
  assert.equal(await nav.locator("[data-marker]").evaluate(el => getComputedStyle(el).transitionDuration), "0s");
  await page.close();
  console.log(edition, "mobile navigation OK");
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const edition of ["forever", "retail"]) await check(browser, edition);
  } finally { await browser.close(); }
})();
