import { chromium } from "playwright";
import { encode } from "next-auth/jwt";
import { randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const [port, output] = process.argv.slice(2);
if (!/^\d+$/.test(port) || !process.env.AUTH_SECRET || process.env.DEV_PERF_FIXTURE !== "1") throw Error("Expected loopback fixture");
const origin = new URL("http://127.0.0.1:" + port).origin;
const vitals = readFileSync(createRequire(import.meta.url).resolve("next/dist/compiled/web-vitals/web-vitals.js"), "utf8");
const browser = await chromium.launch({ args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const data = {};
const routes = [
  "/wow/mythic-plus", "/ru/wow/raids", "/wow/forever", "/wow/forever/dungeons",
  "/wow/forever/dungeons/scholomance", "/ru/wow/characters",
];

async function sample(path, width) {
  const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } });
  try {
    const roster = path.endsWith("/characters");
    const filter = path.endsWith("/dungeons") || path.endsWith("/mythic-plus");
    if (roster) {
      // The isolated benchmark has no workspace backend. Keep the roster
      // request, authentication and the 36 character cards real on both builds.
      await page.route(origin + "/api/wow/workspace**", route => route.fulfill({ json: { documents: [] } }));
      const salt = "authjs.session-token";
      const token = { name: "Sample", farmAccount: "fixture", battleNetAccessToken: randomUUID(), battleNetExpiresAt: Date.now()/1000 + 300 };
      const value = await encode({ token, secret: process.env.AUTH_SECRET, salt });
      await page.context().addCookies([{ name: salt, value, url: origin, httpOnly: true, sameSite: "Lax" }]);
    }
    await page.addInitScript({ content: `(() => {
      const module = {exports:{}}, __dirname = "";
      ${vitals}
      window.lab = {};
      module.exports.onINP(m => window.lab.inp = m.value, {reportAllChanges:true,durationThreshold:16});
    })()` });
    await page.addInitScript(isRoster => {
      new PerformanceObserver(list => { window.lab.lcp = list.getEntries().at(-1).startTime; })
        .observe({ type: "largest-contentful-paint", buffered: true });
      if (isRoster) new MutationObserver((_, observer) => {
        if (document.querySelector("[data-character-card]")) {
          window.lab.cards = performance.now();
          observer.disconnect();
        }
      }).observe(document, { subtree: true, childList: true });
    }, roster);
    const response = await page.goto(origin + path);
    const moved = roster && page.url() === origin + "/ru/account/retail#characters";
    if (!response.ok() || (!moved && page.url() !== origin + path)) throw Error("Unexpected response for " + path);
    if (roster) await page.waitForFunction(() => document.querySelectorAll("[data-character-card]").length === 36);
    await page.waitForTimeout(600);
    if (filter) {
      const input = page.locator("main input").first();
      await input.focus();
      await input.pressSequentially("ra", { delay: 200 });
      await input.press("Backspace");
      await input.press("Backspace");
      await page.waitForTimeout(600);
    }
    const result = await page.evaluate(() => window.lab);
    if (!result.lcp || (roster && !result.cards)) throw Error("Missing timing " + path);
    return result;
  } finally {
    await page.close();
  }
}

try {
  // One browser context at a time. Discard the first visit per route and viewport.
  for (let pass = 0; pass <= 5; pass++) {
    for (const width of [390, 1440]) {
      for (const path of routes) {
        const values = await sample(path, width);
        if (!pass) continue;
        if (path.endsWith("/dungeons") || path.endsWith("/mythic-plus")) data[width + " " + path + " inp"] ??= [];
        for (const [metric, value] of Object.entries(values)) {
          if (metric === "inp" && value === 0) continue;
          (data[width + " " + path + " " + metric] ??= []).push(value);
        }
      }
    }
  }
  writeFileSync(output, JSON.stringify(data));
} finally {
  await browser.close();
}
