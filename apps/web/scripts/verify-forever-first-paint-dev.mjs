import assert from "node:assert/strict";
import { chromium } from "playwright";

// Structural guard for duplicate Forever loading scenes. Measure timing separately
// because LCP depends on the machine and the browser's image cache.
const base = "http://127.0.0.1:3240";
const browser = await chromium.launch();
try {
  for (const [prefix, width] of [["", 1440], ["/ru", 390]]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    for (const suffix of ["", "/dungeons", "/dungeons/scholomance"]) {
      const path = prefix + "/wow/forever" + suffix;
      const response = await page.goto(base + path);
      assert.equal(response.status(), 200, path);
      const html = await response.text();
      // Count the server-rendered frames, including any hidden streaming fallbacks.
      assert.equal(html.match(/<[^>]+ data-forever="[^"]+"/g)?.length, 1, path);
      const frame = page.locator("[data-forever]");
      const art = frame.locator('img[fetchpriority="high"][decoding="sync"]').first();
      await art.evaluate(image => image.decode());
      assert.ok(await frame.locator("h1").first().isVisible(), path);
      if (suffix.endsWith("/scholomance")) {
        const map = frame.locator('#map img[src*="/routes/scholomance-"]').first();
        assert.equal(await map.getAttribute("loading"), "lazy");
        assert.equal(await map.getAttribute("fetchpriority"), "low");
        await frame.locator('a[href="#map"]').first().click();
        await map.scrollIntoViewIfNeeded();
        await map.evaluate(image => image.decode());
        assert.ok(await map.isVisible());
        await frame.locator("#loot").scrollIntoViewIfNeeded();
        assert.ok(await frame.locator("#loot").isVisible());
      }
      if (suffix === "/dungeons") {
        const last = frame.locator("li:has(> details)").last();
        await last.scrollIntoViewIfNeeded();
        await last.locator("summary").first().click();
        await last.locator("details[open] a").first().waitFor({ state: "visible", timeout: 5000 });
        await page.keyboard.press("Tab");
        assert.ok(await last.locator("details[open] a:focus").count());
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path);
      assert.deepEqual(errors, [], path);
      console.log(path, "OK");
    }
    await page.close();
  }
} finally {
  await browser.close();
}
