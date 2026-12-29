// Run against a server with the public catalog enabled.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
try {
  for (const prefix of ["", "/ru"]) {
    const base = process.env.DESIGN_BASE_URL ?? "http://127.0.0.1:3000";
    const page = await browser.newPage({ viewport: { width: 1440, height: 980 } });
    const main = page.getByRole("main");
    const lower = main.getByRole("spinbutton").nth(0);
    const upper = main.getByRole("spinbutton").nth(1);
    const submit = main.getByRole("button", { name: /^(Apply|Применить)$/ });
    await page.goto(base + prefix + "/library/items");
    await lower.fill("80");
    await upper.fill("20");
    await submit.click();
    await main.getByRole("alert").waitFor();
    assert.equal(await lower.getAttribute("aria-invalid"), "true");
    assert.equal(await upper.getAttribute("aria-invalid"), "true");
    assert.equal(new URL(page.url()).search, "");
    await main.getByRole("button", { name: /^(Swap levels|Поменять местами)$/ }).click();
    await page.waitForURL(url => url.searchParams.get("minLevel") === "20");
    await main.getByRole("table").waitFor();
    assert.doesNotMatch(await main.innerText(), /(?:Found|Найдено):\s*—/);
    await main.getByRole("link", { name: /^(Reset all|Сбросить всё)$/ }).click();
    await page.waitForURL(url => !url.search);
    assert.equal(await lower.inputValue(), "");
    assert.equal(await upper.inputValue(), "");
    await main.getByRole("combobox").first().fill("thunderfury");
    await main.getByRole("button", { name: /^(Search|Найти)$/ }).click();
    await page.waitForURL(url => url.searchParams.get("q") === "thunderfury");
    const query = new URL(page.url()).searchParams;
    assert.ok(!query.has("minLevel") && !query.has("maxLevel"));
    await page.close();
  }
} finally {
  await browser.close();
}
