// Run against a running site with AUCTION_QA_URL. Prices are deterministic.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const site = process.env.AUCTION_QA_URL ?? "http://127.0.0.1:3141";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  for (const width of [375, 1440]) {
    const mobile = width === 375;
    const page = await browser.newPage({ viewport: { width, height: 900 }, isMobile: mobile, hasTouch: mobile, reducedMotion: "reduce" });
    const hit = locator => mobile ? locator.tap() : locator.click();
    const items = [1, 2].map(itemId => ({
      itemId, market: "commodities", name: `Ore ${itemId}`, iconUrl: null, level: 23, rank: null,
      classId: 7, subclassId: 7, qualityId: 1, minPrice: 100, medianPrice: 200, quantity: 3000, lots: 2,
      ladder: [[100, 1000], [200, 2000]],
    }));
    await page.route("**/api/wow/auction?**", route => route.fulfill({
      json: new URL(route.request().url()).searchParams.get("action") === "realms" ? { realms: [] } : { items, sourceUpdatedAt: new Date().toISOString(), stale: false, truncated: false },
    }));
    await page.goto(site + "/wow/auction?all=1", { waitUntil: "domcontentloaded" });
    await hit(page.getByRole("button", { name: "Decline", exact: true }));
    const rows = page.locator("[data-item-open]");
    const selected = page.locator("tbody input:checked");
    for (let i = 0; i < items.length; i++) {
      await hit(rows.nth(i));
      await hit(page.getByRole("button", { name: "Add to compare", exact: true }));
      await page.waitForURL(url => url.searchParams.get("items")?.split(",").length === i + 1);
      if (i === 0) await hit(page.getByRole("button", { name: "Close", exact: true }));
      else await page.goBack();
      await page.waitForURL(url => !url.searchParams.has("item") && url.searchParams.get("items")?.split(",").length === i + 1);
      await selected.nth(i).waitFor({ state: "attached" });
      assert.equal(await selected.count(), i + 1);
    }
    await page.goForward();
    await page.waitForURL(url => url.searchParams.has("item"));
    await page.goBack();
    await page.waitForURL(url => !url.searchParams.has("item") && url.searchParams.get("items")?.split(",").length === 2);
    await hit(page.getByRole("button", { name: /^Compare · 2/ }));
    await hit(page.locator("tbody th button").first());
    const quantity = page.locator("input[id^=auction-buy]");
    await quantity.fill("987");
    await quantity.press("Tab");
    await page.waitForURL(url => url.searchParams.get("qty") === "987");
    await page.goBack();
    await page.waitForFunction(() => document.querySelector("#auction-compare-qty")?.value === "987");
    assert.equal(new URL(page.url()).searchParams.get("qty"), "987");
    console.log("Auction history passed", width);
    await page.close();
  }
} finally {
  await browser.close();
}
