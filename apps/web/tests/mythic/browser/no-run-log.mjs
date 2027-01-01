// Run against a QA server with no replay or similar run for RUN_QA_ID.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const site = process.env.RUN_QA_URL ?? "http://127.0.0.1:3141";
const id = process.env.RUN_QA_ID ?? "27529314";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  for (const prefix of ["", "/ru"]) {
    for (const width of [375, 1024, 1440]) {
      const mobile = width < 900;
      const page = await browser.newPage({ viewport: { width, height: 900 }, isMobile: mobile, hasTouch: mobile, reducedMotion: "reduce" });
      await page.goto(`${site}${prefix}/wow/mythic-plus/routes/${id}`, { waitUntil: "domcontentloaded" });
      await page.locator("#route [role=status]").waitFor();
      await page.evaluate(() => document.fonts.ready);
      const [group, timer, route] = await Promise.all(["group", "clock", "route"].map(key => page.locator(`#${key}`).boundingBox()));
      assert.ok(group.y + group.height <= timer.y);
      if (mobile) assert.ok(timer.y + timer.height <= route.y);
      else {
        assert.ok(timer.x + timer.width <= route.x);
        assert.ok(Math.abs(timer.y - route.y) < 2);
      }
      const link = page.locator("#route a");
      assert.ok((await link.getAttribute("href")).startsWith(`${prefix}/wow/mythic-plus/midnight-season-2/`));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
