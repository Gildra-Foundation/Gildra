/**
 * Clicks through the Mythic+ dungeon page: the route, the reader's role, a run, enemies and loot, in both languages.
 *   MYTHIC_BASE_URL=http://127.0.0.1:5190 npm run qa:mythic -w @gildra/web
 */
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.MYTHIC_BASE_URL ?? "http://127.0.0.1:5173";
const slug = process.env.MYTHIC_DUNGEON ?? "kings-rest";
const browser = await chromium.launch();

for (const locale of ["en", "ru"]) for (const width of [1440, 390]) {
  const at = `${locale} ${width}`;
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce", hasTouch: width < 500 });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // `next dev` turns every anchor into a router call; production leaves #links to the browser.
  await page.addInitScript(() => document.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest('a[href^="#"]')) event.stopImmediatePropagation();
  }));
  await page.goto(`${base}${locale === "ru" ? "/ru" : ""}/wow/mythic-plus/midnight-season-2/${slug}?qa=1#pull-3`, { waitUntil: "load", timeout: 90_000 });

  const heading = page.locator("#pull-heading"), panel = page.getByTestId("pull-selected-panel"), actions = page.getByTestId("pull-selected-actions");
  const selected = async (number) => {
    await page.waitForFunction((value) => new RegExp(`\\s${value} / `).test(document.querySelector("#pull-heading")?.textContent ?? ""), number);
    assert.equal(new URL(page.url()).hash, `#pull-${number}`, `${at}: address of pull ${number}`);
    assert.equal(await page.locator(`[data-pull-index="${number - 1}"]`).getAttribute("aria-pressed"), "true", `${at}: marker of pull ${number}`);
  };
  await selected(3); // a link to a pull opens it
  await panel.getByRole("button").nth(1).click();
  await selected(4);
  await page.locator('[data-pull-choice="0"]').click();
  await selected(1);
  assert.ok(await heading.isVisible(), `${at}: pull heading`);

  for (const [index, role] of ["all", "tank", "healer", "dps"].entries()) {
    await page.getByTestId("pull-role-picker").locator("[role=radio], [role=tab], button").nth(index).click();
    await page.waitForFunction((value) => document.querySelector('[data-testid="pull-selected-actions"]')?.getAttribute("data-role") === value, role);
  }
  await page.getByTestId("pull-role-picker").locator("[role=radio], [role=tab], button").first().click();
  assert.ok(await actions.locator("[data-action-group]").count(), `${at}: abilities of the pull`);

  await panel.locator('a[href^="#npc-"]').first().click();
  await page.waitForFunction(() => { const top = document.querySelector(location.hash)?.getBoundingClientRect().top ?? -1; return top >= 0 && top < innerHeight; });
  await page.locator('#bosses a[href^="#loot-"]').first().click();
  await page.waitForFunction(() => document.querySelectorAll("[data-loot-item][hidden]").length > 0);
  assert.ok(await page.locator("[data-loot-item]:not([hidden])").count(), `${at}: the boss has loot`);

  // Full screen covers the site header, so its own controls stay in reach; Esc leaves it.
  await page.evaluate(() => scrollTo(0, 0));
  await page.locator("#map").getByRole("button", { name: /full screen|на весь экран/i }).click();
  await page.locator("#map[data-expanded]").waitFor();
  assert.ok(await page.evaluate(() => Boolean(document.elementFromPoint(innerWidth / 2, 8)?.closest("#map"))), `${at}: full screen under the site header`);
  await page.keyboard.press("Escape");
  await page.locator("#map:not([data-expanded])").waitFor();

  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${at}: page scrolls sideways`);
  assert.deepEqual(errors, [], `${at}: page errors`);
  console.log(`ok ${at}`);
  await context.close();
}
await browser.close();
