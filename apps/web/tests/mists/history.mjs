import assert from "node:assert/strict";
import { chromium } from "playwright-core";

// Client navigation can remount a previous class with its pre-edit server snapshot.
const base = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  for (const prefix of ["", "/ru"]) {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    await page.addInitScript(() => localStorage.setItem("gildra-consent", "declined"));
    const root = prefix + "/wow/mists/talents";
    const path = root + "/warrior";
    const query = "?spec=fury&talents=230000";
    const talents = page.getByRole("group", { name: /^(Level|Уровень)/ }).getByRole("button");
    const choices = [page.getByRole("button", { name: /^(Fury|Неистовство)$/ }), talents.nth(1), talents.nth(5)];
    for (const reset of [false, true]) {
      await page.goto(base + path + (reset ? query : ""));
      if (reset) {
        await page.getByRole("button", { name: /^(Reset|Сбросить)$/ }).click();
      } else {
        for (const choice of choices) await choice.click();
      }
      const edited = base + path + (reset ? "" : query);
      await page.waitForURL(edited);
      await page.locator(`main a[href="${root}/mage"]`).click();
      await page.locator(`main a[href="${path}"]`).waitFor();
      await page.goBack();
      await page.locator('main [aria-current=page]').filter({ hasText: /Воин|Warrior/ }).first().waitFor();
      assert.equal(page.url(), edited);
      for (const choice of choices) assert.equal(await choice.getAttribute("aria-pressed"), String(!reset));
    }
    await page.close();
  }
} finally {
  await browser.close();
}
