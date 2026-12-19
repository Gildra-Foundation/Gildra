const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 800 }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(() => {
      localStorage.setItem("gildra-consent", "declined");
      Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => { throw Error("denied"); } } });
    });
    let attempts = 0;
    await page.route("**/api/wow/logs/status", route => route.fulfill(++attempts === 1
      ? { status: 503, json: {} }
      : { json: { configured: true, connected: false } }));
    await page.route("**/api/wow/workspace/history?**", route => route.fulfill({ json: { runs: [{
      id: "sample", kind: "talent", createdAt: "2026-03-01T10:00:00Z", label: "My build",
      scenario: { id: "raid", targets: 1, durationSeconds: 180 }, metrics: { dps: 10000 },
    }] } }));
    await page.route("**/history/sample/share?**", route => route.fulfill({ json: { id: "share", token: "test" } }));
    const origin = process.env.PREVIEW_ORIGIN ?? "http://127.0.0.1:3297";
    await page.goto(origin + "/dev/character-preview/zulut#logs");
    const logs = page.locator("#audit-logs");
    await logs.getByRole("button", { name: "Retry" }).click();
    await logs.locator("a").first().waitFor();
    assert.equal(attempts, 2);
    for (const id of ["talents", "upgrades", "logs", "history"]) {
      const tab = page.locator('#character-tools [data-tab="' + id + '"]').first();
      const bounds = await tab.boundingBox();
      assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= 320);
      await tab.click();
      await page.locator('[data-tool-panel="' + id + '"]').waitFor();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    const history = page.locator("#audit-history");
    await history.getByRole("button", { name: "Share" }).click();
    await history.locator("[data-shared]").waitFor({ timeout: 8000 });
    assert.deepEqual(errors, []);
    console.log("PASS tabs, logs retry and clipboard denial");
  } finally {
    await browser.close();
  }
})();
