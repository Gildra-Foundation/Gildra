import assert from "node:assert/strict";
import { chromium } from "playwright";

const site = process.env.SEARCH_QA_URL ?? "http://127.0.0.1:3141";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  for (const [prefix, query, next] of [["", "gold", "cloth"], ["/ru", "золото", "ткань"]]) {
    for (const width of [375, 1440]) {
      const touch = width < 720;
      const page = await browser.newPage({ viewport: { width, height: 900 }, isMobile: touch, hasTouch: touch });
      page.setDefaultTimeout(15000);
      await page.addInitScript(() => localStorage.setItem("gildra-consent", "declined"));
      await page.goto(site + prefix + "/search?q=19019");
      const field = page.locator("#platform-search-input");
      const matches = url => new URL(url).searchParams.get("q") === query;
      const response = Promise.withResolvers();
      await page.route("**/search?*", async route => {
        if (matches(route.request().url())) await response.promise;
        await route.continue();
      });
      const submitted = page.waitForRequest(req => matches(req.url()));
      await field.fill(query);
      await field.press("Enter");
      await submitted;
      await field.fill(next);
      response.resolve();
      const results = page.locator("[data-results] [role=status]").filter({ hasText: query }).first();
      await results.waitFor();
      assert.equal(await field.inputValue(), next);
      assert.ok(await field.evaluate(node => document.activeElement === node));
      await page.locator("form:has(#platform-search-input) a[aria-label]").click();
      await page.waitForURL(url => !url.searchParams.has("q"));
      await results.waitFor({ state: "hidden" });
      assert.equal(await field.inputValue(), "");
      await page.goBack();
      await page.waitForURL(url => matches(url.href));
      // Popstate changes the address before React restores the previous result tree.
      await results.waitFor();
      assert.equal(await field.inputValue(), query);
      await page.close();
      console.log("ok", prefix || "/en", width);
    }
  }
} finally {
  await browser.close();
}
