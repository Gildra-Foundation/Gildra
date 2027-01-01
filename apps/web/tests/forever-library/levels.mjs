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
    const reset = form.locator("a");
    const submit = form.locator('button[type="submit"]');
    await page.goto(base + prefix + "/wow/forever/library?type=item&quality=4");
    const quality = form.locator('[name="quality"]');
    assert.equal(await quality.inputValue(), "4");
    await reset.click();
    await reset.waitFor({ state: "detached" });
    assert.equal(await quality.inputValue(), "");
    await submit.click();
    await page.waitForURL(url => url.searchParams.has("q"));
    assert.equal(new URL(page.url()).searchParams.get("quality"), "");

    await page.goto(base + prefix + "/wow/forever/professions/alchemy");
    const source = form.locator('[name="source"]');
    const camp = form.locator('[name="camp"]');
    const fresh = form.locator('[name="fresh"]');
    await source.selectOption("trainer");
    await camp.selectOption("yes");
    await fresh.check();
    await submit.click();
    await page.waitForURL(url => url.searchParams.get("fresh") === "yes");
    await reset.click();
    await reset.waitFor({ state: "detached" });
    assert.equal(await source.inputValue(), "all");
    assert.equal(await camp.inputValue(), "all");
    assert.equal(await fresh.isChecked(), false);
    await submit.click();
    await page.waitForURL(url => url.searchParams.has("source"));
    const params = new URL(page.url()).searchParams;
    assert.equal(params.get("source"), "all");
    assert.equal(params.get("camp"), "all");
    assert.equal(params.has("fresh"), false);
    await page.close();
  }
} finally {
  await browser.close();
}
