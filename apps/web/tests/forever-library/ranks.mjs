import assert from "node:assert/strict";
import { chromium } from "playwright-core";

// Check clicks after the app has installed navigation interception. Loading the URL
// directly also highlights the rank when client-side navigation is broken.
const base = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  for (const prefix of ["", "/ru"]) {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    await page.addInitScript(() => localStorage.setItem("gildra-consent", "declined"));
    const root = base + prefix + "/wow/forever";
    const ready = page.locator("[data-route-ready]");
    const target = page.locator('#rank-5[aria-current="location"]');
    const verify = async (id, effect) => {
      await page.waitForURL(root + "/library/spell/" + id + "#rank-5");
      assert.match(await target.innerText(), effect);
      assert.notEqual(await target.evaluate(node => getComputedStyle(node).outlineStyle), "none");
      await target.evaluate(node => {
        const rect = node.getBoundingClientRect();
        if (rect.top < 0 || rect.bottom > innerHeight + 1) throw Error("Selected rank is out of view");
      });
    };
    await page.goto(root + "/changes?class=priest#changes");
    await ready.waitFor();
    await page.locator("main summary").filter({ hasText: /Power in Light|Усиливающий Свет/ }).first().click();
    await page.locator("main summary:visible").filter({ hasText: /Other ranks|Остальные ранги/ }).first().click();
    await page.locator('main a[href$="/spell/1309969#rank-5"]').click();
    await verify(1309969, /10%/);

    await page.goto(root + "/talent-calc/druid");
    await ready.waitFor();
    const calc = page.locator("[data-forever-calculator=druid]");
    for (let rank = 1; rank <= 5; rank++) await calc.locator("[data-node]").first().click();
    await calc.locator('h2 a[href$="/spell/16814#rank-5"]').click();
    await verify(16814, /50%/);
    await page.close();
  }
} finally {
  await browser.close();
}
