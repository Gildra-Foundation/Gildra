import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = "http://127.0.0.1:3240";
const browser = await chromium.launch();
try {
  for (const [path, query] of [["/wow/classes", "mage"], ["/ru/wow/forever", "маг"]]) {
    const page = await browser.newPage();
    let searches = 0;
    page.on("request", request => {
      if (request.url() === origin + "/api/platform/site-search") searches++;
    });
    const document = await page.goto(origin + path);
    assert.equal(document.status(), 200);
    assert.match(document.headers()["cache-control"], /no-store/);
    const css = await page.locator('link[rel="stylesheet"][href^="/_next/static/"]').first().getAttribute("href");
    assert.ok(css);
    for (const [url, status, policy] of [
      [css, 200, /immutable/],
      ["/assets/wow/versions/retail.png", 200, /private, max-age=300$/],
      ["/_next/static/chunks/missing-performance-test.js", 404, /no-store/],
    ]) {
      const response = await page.request.get(origin + url);
      assert.equal(response.status(), status, url);
      assert.match(response.headers()["cache-control"], policy, url);
      assert.match(response.headers()["x-robots-tag"], /noindex/);
    }
    await page.waitForTimeout(1500);
    assert.equal(searches, 0, "Idle page fetched the quick search index");
    for (let i = 0; i < 2; i++) {
      await page.keyboard.press("Control+k");
      const dialog = page.getByRole("dialog").filter({ has: page.getByRole("combobox") });
      await dialog.getByRole("combobox").fill(query, { timeout: 5000 });
      await dialog.getByRole("option").first().waitFor({ timeout: 5000 });
      await page.keyboard.press("Escape");
      // The first Escape clears the query. The second closes the dialog.
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden", timeout: 5000 });
    }
    assert.equal(searches, 1, "The dialog should reuse its index");
    await page.close();
    console.log(path, "OK");
  }
} finally {
  await browser.close();
}
