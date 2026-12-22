#!/usr/bin/env node
// Measures empty space, first-screen position and overflow of rendered pages (rules: docs/design/reference/README.md).
//
//   npm run design:density -- <base-url> <path…>
//   npm run design:density -- http://127.0.0.1:3000 /wow/raids /wow/mythic-plus --out .artifacts/density
//
//   --widths 1440:en,390:ru   viewport and language of each run (ru adds the /ru prefix)
//   --out <dir>               also write density.json and a JPG of the top of every page
//   --pool 3                  pages open at once
//   --max-band 96  --max-half 0.35  --max-answer 420  --max-answer-phone 560
//
// Exit code: 0 every page is within the limits, 1 a page is over a limit or did not load, 2 wrong call.
//
// How: the page's <main> (without the site footer) is laid over a 16 px grid; a cell is filled when visible text, a picture
// or a control touches it. Borders, backgrounds and big hidden decoration do not count, so a framed box with nothing in it is empty.
//   band    the tallest full-width strip without content
//   half    share of the rows with content whose content ends left of 55 % of the content column (wide screens only)
//   answer  where the first list, table, form, picture or map after the page heading begins, px from the top of the page
//   over    horizontal overflow, px
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const options = { widths: "1440:en,390:ru", out: "", pool: "3", "max-band": "96", "max-half": "0.35", "max-answer": "420", "max-answer-phone": "560" };
const positional = [];
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const name = argv[i].startsWith("--") ? argv[i].slice(2) : null;
  if (name === null) positional.push(argv[i]);
  else if (name in options && argv[i + 1] !== undefined) options[name] = argv[++i];
  else { console.error(`unknown option ${argv[i]}`); process.exit(2); }
}
const [baseArgument, ...paths] = positional;
if (!/^https?:\/\//.test(baseArgument ?? "") || !paths.length || paths.some((p) => !p.startsWith("/"))) {
  console.error("usage: npm run design:density -- <base-url> <path…> [--widths 1440:en,390:ru] [--out dir]");
  process.exit(2);
}
const base = baseArgument.replace(/\/+$/, "");
const variants = options.widths.split(",").map((pair) => { const [width, locale = "en"] = pair.split(":"); return { width: Number(width), locale }; });
const limits = { band: +options["max-band"], half: +options["max-half"], answer: +options["max-answer"], answerPhone: +options["max-answer-phone"] };
if ([...Object.values(limits), ...variants.map((v) => v.width)].some((n) => !Number.isFinite(n))) { console.error("a limit or a width is not a number"); process.exit(2); }
const PHONE = 600;
const outDir = options.out ? path.resolve(process.env.INIT_CWD ?? process.cwd(), options.out) : "";
if (outDir) fs.mkdirSync(outDir, { recursive: true });

/** Runs in the page. */
function measure() {
  const CELL = 16;
  const width = innerWidth;
  const root = document.querySelector("main") ?? document.body;
  const box = root.getBoundingClientRect();
  const top = Math.max(0, box.top + scrollY);
  const footer = [...document.querySelectorAll("footer")].pop();
  const end = Math.max(top + 1, footer && root.contains(footer) ? footer.getBoundingClientRect().top + scrollY : box.bottom + scrollY);
  const cols = Math.ceil(width / CELL);
  const rows = Math.ceil((end - top) / CELL);
  const grid = new Uint8Array(cols * rows);
  const mark = (r) => {
    if (r.width < 2 || r.height < 2) return;
    const x1 = Math.min(cols - 1, Math.floor((r.right - 1) / CELL));
    const y1 = Math.min(rows - 1, Math.floor((r.bottom + scrollY - top - 1) / CELL));
    for (let y = Math.max(0, Math.floor((r.top + scrollY - top) / CELL)); y <= y1; y++)
      for (let x = Math.max(0, Math.floor(r.left / CELL)); x <= x1; x++) grid[y * cols + x] = 1;
  };
  const shown = (e) => (e.checkVisibility ? e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : true);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node; (node = walker.nextNode());) {
    const parent = node.parentElement;
    if (!node.data.trim() || !shown(parent) || parent.closest("script,style,noscript,[aria-hidden=true]")) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) mark(r);
  }
  for (const e of root.querySelectorAll("img,svg,canvas,video,input,select,button,textarea,iframe")) {
    if (!shown(e)) continue;
    const r = e.getBoundingClientRect();
    if (r.width * r.height > 40000 && e.closest("[aria-hidden=true]")) continue; // a backdrop, not content
    mark(r);
  }

  const container = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--atlas-container")) || 1320;
  const column = Math.min(width, container);
  const halfAt = Math.floor(((width - column) / 2 + column * 0.55) / CELL);
  const bands = [];
  let run = 0, content = 0, half = 0, filled = 0;
  for (let y = 0; y <= rows; y++) {
    let count = 0, last = -1;
    if (y < rows) for (let x = 0; x < cols; x++) if (grid[y * cols + x]) { count++; last = x; }
    if (y < rows && !count) { run++; continue; }
    if (run) bands.push({ at: Math.round((y - run) * CELL + top), px: run * CELL });
    run = 0; filled += count;
    if (count) { content++; if (last < halfAt) half++; }
  }

  // The answer: the first list, table, form, picture or map after the heading. The heading's own block, breadcrumbs and menus are not it.
  const headings = [...document.querySelectorAll("h1")];
  const h1 = headings[0];
  const header = h1?.closest("header");
  const answer = [...root.querySelectorAll("[data-answer],table,[role=table],[role=grid],[role=tabpanel],form,ul,ol,dl,article,figure,canvas,iframe,input,select,img")].find((e) => {
    if (!shown(e) || e.closest("nav,footer,[aria-hidden=true]") || header?.contains(e)) return false;
    if (h1 && !(h1.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)) return false;
    const r = e.getBoundingClientRect();
    return r.width >= 120 && r.height >= 24;
  });
  return {
    height: Math.round(end - top),
    fill: +(filled / Math.max(1, rows * Math.ceil(column / CELL))).toFixed(2),
    band: bands.reduce((a, b) => (b.px > a.px ? b : a), { at: 0, px: 0 }),
    bands,
    half: +(half / Math.max(1, content)).toFixed(2),
    answer: answer ? Math.round(answer.getBoundingClientRect().top + scrollY) : null,
    h1: headings.length,
    over: document.documentElement.scrollWidth - width,
  };
}

function problems(row) {
  if (row.error) return [row.error];
  if (row.status >= 400) return [`HTTP ${row.status}`];
  const phone = row.width < PHONE;
  const answerLimit = phone ? limits.answerPhone : limits.answer;
  return [
    row.over > 0 && `horizontal overflow ${row.over} px`,
    row.band.px > limits.band && `empty strip ${row.band.px} px at y=${row.band.at}`,
    !phone && row.width >= 1000 && row.half > limits.half && `right half empty in ${Math.round(row.half * 100)} % of the rows`,
    row.answer === null ? "no list, table, form or picture after the heading" : row.answer > answerLimit && `the answer starts at ${row.answer} px (limit ${answerLimit})`,
    row.h1 !== 1 && `${row.h1} h1`,
  ].filter(Boolean);
}

const browser = await chromium.launch();
const jobs = paths.flatMap((route) => variants.map((v) => ({ route, ...v })));
const results = [];
async function work() {
  for (let job; (job = jobs.shift());) {
    const phone = job.width < PHONE;
    const context = await browser.newContext({ viewport: { width: job.width, height: phone ? 844 : 900 }, reducedMotion: "reduce", isMobile: phone, hasTouch: phone });
    const route = job.locale === "ru" ? (job.route === "/" ? "/ru" : `/ru${job.route}`) : job.route;
    const page = await context.newPage();
    try {
      const response = await page.goto(base + route, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {});
      await page.addStyleTag({ content: "[class*=cookieNotice]{display:none!important}" });
      // Scroll once through the page, so lazy pictures and sections are in place.
      await page.evaluate(async () => {
        for (let y = 0; y < Math.min(document.body.scrollHeight, 16_000); y += 1000) { scrollTo(0, y); await new Promise((done) => setTimeout(done, 40)); }
        scrollTo(0, 0);
      });
      await page.waitForTimeout(400);
      const row = { route, width: job.width, status: response?.status() ?? 0, ...(await page.evaluate(measure)) };
      results.push(row);
      if (outDir) {
        const name = `${route.replace(/\W+/g, "_").replace(/^_|_$/g, "") || "home"}-${job.width}.jpg`;
        await page.screenshot({ path: path.join(outDir, name), type: "jpeg", quality: 60, fullPage: true, clip: { x: 0, y: 0, width: job.width, height: Math.min(row.height + 200, 4500) } });
      }
    } catch (error) {
      results.push({ route, width: job.width, error: String(error.message).split("\n")[0].slice(0, 160) });
    }
    await context.close();
  }
}
await Promise.all(Array.from({ length: Math.max(1, Number(options.pool) || 1) }, work));
await browser.close();

results.sort((a, b) => a.route.localeCompare(b.route) || b.width - a.width);
let failed = 0;
for (const row of results) {
  const list = problems(row);
  if (list.length) failed++;
  const numbers = row.error ? "" : `band=${row.band.px} half=${row.half} answer=${row.answer ?? "-"} over=${row.over} fill=${row.fill} height=${row.height}`;
  console.log(`${list.length ? "FAIL" : "ok  "} ${row.width} ${row.route}  ${numbers}${list.length ? `\n       ${list.join("; ")}` : ""}`);
}
if (outDir) fs.writeFileSync(path.join(outDir, "density.json"), JSON.stringify({ base, limits, results: results.map((row) => ({ ...row, problems: problems(row) })) }, null, 1));
console.log(failed ? `${failed} of ${results.length} failed: over the limits or not loaded` : `${results.length} pages within the limits`);
process.exit(failed ? 1 : 0);
