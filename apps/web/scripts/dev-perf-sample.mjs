// Dev CI runs this same probe against both revisions, each on loopback.
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";

const [port, output] = process.argv.slice(2);
if (!/^\d+$/.test(port) || !output) throw Error("Expected PORT OUTPUT.json");
const origin = new URL("http://127.0.0.1:" + port).origin;
const paths = [
  "/wow/mythic-plus", "/wow/raids", "/wow/auction", "/wow/characters",
  "/wow/forever", "/wow/forever/dungeons", "/wow/forever/dungeons/scholomance",
  "/wow/forever/library", "/wow/forever/auction",
];

const browser = await chromium.launch({
  args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"],
});
const results = {};
try {
  for (const width of [390, 1440]) {
    for (const prefix of ["", "/ru"]) {
      for (const path of paths) {
        const route = prefix + path;
        const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } });
        await page.addInitScript(() => {
          performance.setResourceTimingBufferSize(2000);
          window.lcp = 0;
          new PerformanceObserver(list => {
            window.lcp = list.getEntries().at(-1).startTime;
          }).observe({ type: "largest-contentful-paint", buffered: true });
        });
        const response = await page.goto(origin + route);
        // The previous revision still renders the legacy roster in place.
        const moved = path === "/wow/characters" && page.url() === origin + prefix + "/account/retail#characters";
        if (response.status() !== 200 || (!moved && page.url() !== origin + route)) {
          throw Error(route + ": unexpected response " + response.status() + " at " + page.url());
        }
        await page.waitForTimeout(1500);
        // On a slow visit the fixed window ended before the page's own requests did,
        // and the same code measured 188 KiB of JavaScript less.
        await page.waitForLoadState("networkidle", { timeout: 15000 });
        const row = await page.evaluate(() => {
          const totals = { js: 0, css: 0, img: 0, lcp: Math.round(window.lcp) };
          for (const entry of performance.getEntriesByType("resource")) {
            const url = new URL(entry.name);
            if (url.origin !== location.origin) continue;
            const size = entry.decodedBodySize;
            if (/\.js$/.test(url.pathname)) totals.js += size;
            else if (/\.css$/.test(url.pathname)) totals.css += size;
            else if (/\.(webp|avif|png|jpe?g|svg|gif)$|\/_next\/image$/.test(url.pathname)) totals.img += size;
          }
          return totals;
        });
        await page.close();
        const key = width + " " + route;
        console.log(key, row);
        if (!row.js || !row.css || !row.lcp) throw Error("Incomplete measurement: " + key);
        results[key] = row;
      }
    }
  }
  writeFileSync(output, JSON.stringify(results, null, 2));
} finally {
  await browser.close();
}
