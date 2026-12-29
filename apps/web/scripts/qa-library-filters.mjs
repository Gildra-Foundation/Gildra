// Run against a server with the public catalog enabled. Optional LIBRARY_CASES=03,04 (and LIBRARY_LANG=ru).
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.DESIGN_BASE_URL ?? "http://127.0.0.1:3000";
const cases = process.env.LIBRARY_CASES?.split(",");
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
const desktop = { width: 1440, height: 980 };
const mobile = { width: 390, height: 844 };
const edition = "wow_classic_hardcore";
const blade = "1b0753f1-094d-4812-8ae5-a5c78ffbefaf";
const frost = "5bd47e99-872c-41da-ae85-7f05570513ab";
const cone = "96fb2c22-4b6a-4228-8d0e-6834226ee45b";

async function values(page, heading) {
  const table = page.locator("#catalog-results table");
  await table.locator("tbody tr").first().waitFor();
  const index = (await table.locator("thead th").allTextContents()).findIndex(label => heading.test(label));
  assert.ok(index > 0, "missing column " + heading);
  const cells = await table.locator(`tbody tr td:nth-child(${index + 1})`).allTextContents();
  assert.ok(cells.length > 0);
  return cells;
}

try {
  for (const lang of ["en", "ru"]) {
    if (process.env.LIBRARY_LANG && lang !== process.env.LIBRARY_LANG) continue;
    const prefix = lang === "ru" ? "/ru" : "";
    const page = await browser.newPage({ viewport: desktop });
    page.setDefaultTimeout(25000);
    const results = page.locator("#catalog-results");
    const toolbar = page.locator("[data-catalog-form]");
    const tooltip = page.locator(".db-tooltip-panel:visible").first();
    const go = async path => {
      const response = await page.goto(base + prefix + "/library" + path);
      assert.equal(response.status(), 200, path);
    };
    const check = async (ids, run) => {
      if (cases && !ids.some(id => cases.includes(id))) return;
      const label = lang + " WA-" + ids.join(", WA-");
      try {
        await run();
        console.log("PASS", label);
      } catch (error) {
        console.error("FAIL", label, page.url(), error.message);
        process.exitCode = 1;
      }
    };
    await check(["25", "11"], async () => {
      await go("/items");
      const lower = toolbar.locator('[name="minLevel"]');
      const upper = toolbar.locator('[name="maxLevel"]');
      await lower.fill("80");
      await upper.fill("20");
      await toolbar.getByRole("button", { name: /^(Apply|Применить)$/ }).click();
      await toolbar.getByRole("alert").waitFor();
      assert.equal(await lower.getAttribute("aria-invalid"), "true");
      assert.equal(await upper.getAttribute("aria-invalid"), "true");
      assert.equal(new URL(page.url()).search, "");
      await toolbar.getByRole("button", { name: /^(Swap levels|Поменять местами)$/ }).click();
      await page.waitForURL(url => url.searchParams.get("minLevel") === "20" && url.searchParams.get("maxLevel") === "80");
      await results.locator("tbody tr").first().waitFor();
      await results.getByRole("link", { name: /^(Reset all|Сбросить всё)$/ }).click();
      await page.waitForURL(url => !url.search);
      assert.equal(await lower.inputValue(), "");
      assert.equal(await upper.inputValue(), "");
      await toolbar.locator('[name="q"]').fill("thunderfury");
      await toolbar.getByRole("button", { name: /^(Search|Найти)$/ }).click();
      await page.waitForURL(url => url.searchParams.get("q") === "thunderfury");
      const query = new URL(page.url()).searchParams;
      assert.ok(!query.has("minLevel") && !query.has("maxLevel"));
      await go("/items?minLevel=80&maxLevel=20&product=wow");
      await toolbar.getByRole("alert").waitFor();
      assert.equal(await results.locator("[data-catalog-retry]").count(), 0);
    });
    await check(["43"], async () => {
      await go("/items?facet=equipment%2Farmor%2Fcloth&product=wow");
      await results.locator("tbody tr").first().waitFor();
      assert.doesNotMatch(await results.innerText(), /(?:Found|Найдено):?\s*—/);
    });
    await check(["04"], async () => {
      const levels = async (min, max) => {
        await go(`/items?q=thunderfury&minLevel=${min}&maxLevel=${max}&product=wow`);
        return (await values(page, /Base item level|Базовый ур/)).map(Number);
      };
      const shown = await levels(20, 80);
      assert.ok(shown.every(level => level >= 20 && level <= 80));
      assert.ok((await levels(shown[0], shown[0])).every(level => level === shown[0]));
    });
    await check(["05", "33"], async () => {
      await go("?product=" + edition);
      const search = page.locator("#library-search");
      await search.getByRole("combobox").fill("thunderfury");
      const suggestion = search.locator(`a[href*="${blade}"]`).first();
      assert.equal(new URL(await suggestion.getAttribute("href"), base).searchParams.get("product"), edition);
      if (prefix) await search.getByRole("option", { name: /Все результаты/ }).click();
      else await search.getByRole("button", { name: "Search" }).click();
      await page.waitForURL(url => url.pathname === prefix + "/search" && url.searchParams.get("product") === edition);
      await page.getByRole("heading", { name: /Classic Hardcore/ }).first().waitFor();
      await page.locator('main a[href*="type=items"]').first().click();
      await page.waitForURL(url => url.searchParams.get("type") === "items");
      const weapon = page.locator(`main a[href*="${blade}"]`).first();
      assert.equal(new URL(await weapon.getAttribute("href"), base).searchParams.get("product"), edition);
      await weapon.click();
      await page.waitForURL(url => url.pathname.includes(blade) && url.searchParams.get("product") === edition);
      const text = await tooltip.innerText();
      assert.match(text, prefix ? /Расы:|нет данных о требованиях к расе/i : /Races:|Race requirements are missing/i);
      assert.match(text, prefix ? /численных значений|\+\d+ Ловкость/i : /Stat values are missing|\+\d+ Agility/i);
      assert.doesNotMatch(text, /Есть ограничение по расе|Race restricted/i);
    });
    await check(["34"], async () => {
      await go("/spells?q=" + (prefix ? "Ледяная+стрела" : "Frostbolt") + "&product=wow");
      const rows = results.locator("tbody tr");
      const player = rows.filter({ has: page.locator(`a[href*="${frost}"]`) });
      assert.match(await player.innerText(), prefix ? /ID 116 · Маг/ : /ID 116 · Mage/);
      const texts = await rows.allInnerTexts();
      assert.ok(texts.length > 1 && texts.every(text => /ID \d+/.test(text)));
      assert.equal(new Set(texts).size, texts.length);
    });
    await check(["09", "46"], async () => {
      await go(`/spells/${frost}/${prefix ? "ледяная-стрела" : "frostbolt"}`);
      const first = await tooltip.innerText();
      assert.match(first, /1028–1052/);
      assert.match(first, prefix ? /Время применения 1,75 с/ : /Cast time 1\.75 sec/);
      assert.match(first, prefix ? /изменяет это заклинание/ : /modifies this spell/);
      if (prefix) assert.doesNotMatch(first, /modifies|1\.8 сек/);
      await go(`/spells/${cone}/${prefix ? "конус-холода" : "cone-of-cold"}`);
      const second = await tooltip.innerText();
      assert.match(second, /182–185/);
      assert.match(second, prefix ? /Восстановление 25 с/ : /Cooldown 25 sec/);
    });
    await check(["35"], async () => {
      await go("/classes/832943de-b45f-4dbe-b05b-218eadc500af/" + (prefix ? "охотник-на-демонов" : "demon-hunter"));
      const specs = page.locator('main a[href*="/library/specializations/"]');
      await specs.nth(2).waitFor();
      assert.equal(await specs.count(), 3);
      assert.doesNotMatch((await specs.allInnerTexts()).join(", "), /Initial|Начальный/);
    });
    await check(["03"], async () => {
      if (prefix) await page.setViewportSize(mobile);
      await go("/items");
      const slot = page.locator("#library-filter-slot");
      for (const [value, expected] of [["legs", prefix ? "Ноги" : "Legs"], ["hands", prefix ? "Кисти рук" : "Hands"]]) {
        if (!await slot.isVisible()) await toolbar.locator('label[for="library-filters-toggle"]').click();
        const path = "equipment/slots/" + value;
        await slot.selectOption(path);
        await page.waitForURL(url => url.searchParams.get("facet") === path);
        const shown = await values(page, /^Slot$|^Слот$/);
        assert.ok(shown.every(label => label === expected), JSON.stringify(shown));
      }
    });
    await page.close();
  }
} finally {
  await browser.close();
}
