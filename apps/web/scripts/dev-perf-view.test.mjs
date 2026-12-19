import { strict as assert } from "node:assert";
import { test } from "node:test";
import { chromium } from "playwright";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

test("the dashboard uses measured API percentiles and filters by game", async () => {
  const cwd = mkdtempSync(join(tmpdir(), "dev-performance-"));
  const browser = await chromium.launch();
  try {
    const rows = ["before", "after"].map(phase => ({
      phase, path: "/wow/forever/library/data", group: "API", width: "10", api: 25, p50: 25, p99: 130,
    }));
    writeFileSync(join(cwd, "samples.json"), JSON.stringify(rows));
    execFileSync(process.execPath, [fileURLToPath(new URL("./dev-perf-dashboard.mjs", import.meta.url)), "samples.json", "old", "new"], { cwd });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(pathToFileURL(join(cwd, "performance.html")).href);
    const value = page.locator("tbody td").nth(3);
    assert.equal(await value.textContent(), "25");
    await page.locator("select").last().selectOption("99");
    assert.equal(await value.textContent(), "130");
    await page.locator("select").nth(1).selectOption("Forever");
    assert.equal(await page.locator("tbody tr").count(), 1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  } finally {
    await browser.close();
    rmSync(cwd, { force: true, recursive: true });
  }
});
