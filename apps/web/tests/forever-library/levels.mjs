import assert from "node:assert/strict";
import { chromium } from "playwright-core";

// Use a live Next server so the swap runs through client navigation after hydration.
const base = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  for (const prefix of ["", "/ru"]) {
    const page = await browser.newPage();
    await page.addInitScript(() => localStorage.setItem("gildra-consent", "declined"));
    await page.goto(base + prefix + "/wow/forever/library?type=item&quality=2&minLevel=60&maxLevel=1");
    const form = page.locator('main form[role="search"]:visible');
    const min = form.locator('[name="minLevel"]');
    const max = form.locator('[name="maxLevel"]');
    // Simulate an edit on the error page. A changed input can ignore the next defaultValue.
    await min.fill("40");
    await max.fill("2");
    await page.locator('main [role="alert"] a:visible').click();
    await page.waitForURL(url => url.searchParams.get("minLevel") === "1" && url.searchParams.get("maxLevel") === "60");
    await page.locator('main a[href*="/wow/forever/library/item/"]:visible').first().waitFor();
    assert.equal(await min.inputValue(), "1");
    assert.equal(await max.inputValue(), "60");
    assert.equal(await form.locator('[name="quality"]').inputValue(), "2");
    await form.locator('button[type="submit"]').click();
    await page.waitForURL(url => url.searchParams.has("q"));
    assert.equal(new URL(page.url()).searchParams.get("minLevel"), "1");
    assert.equal(new URL(page.url()).searchParams.get("maxLevel"), "60");
    await page.close();
  }
} finally {
  await browser.close();
}
