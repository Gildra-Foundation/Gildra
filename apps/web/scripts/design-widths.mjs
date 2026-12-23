#!/usr/bin/env node
// Looks for broken layout between the two widths everybody checks: tablets and small laptops.
//
//   npm run design:widths -- <base-url> <path…> [--widths 390,768,834,1100,1280] [--pool 4]
//
// Exit code: 0 nothing found, 1 a page is broken or did not load, 2 wrong call. It reports
//   overflow  the page is wider than the window
//   squashed  a block with text in it got no width, so its text lies over its neighbours
//   outside   text leaves the bordered box it stands in (a row that scrolls inside itself does not count)
import { chromium } from "playwright";

const options = { widths: "390,768,834,1100,1280", pool: "4" };
const positional = [];
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const name = argv[i].startsWith("--") ? argv[i].slice(2) : null;
  if (name === null) positional.push(argv[i]);
  else if (name in options && argv[i + 1] !== undefined) options[name] = argv[++i];
  else { console.error(`unknown option ${argv[i]}`); process.exit(2); }
}
const [base, ...paths] = positional;
const widths = options.widths.split(",").map(Number);
if (!/^https?:\/\//.test(base ?? "") || !paths.length || paths.some((path) => !path.startsWith("/")) || widths.some((width) => !(width > 0)) || !(+options.pool > 0)) {
  console.error("usage: npm run design:widths -- <base-url> <path…> [--widths 390,768,834,1100,1280] [--pool 4]");
  process.exit(2);
}

/** Runs in the page. */
function inspect() {
  const found = [];
  const window_ = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > window_ + 1) found.push(`overflow  ${document.documentElement.scrollWidth - window_} px`);
  const name = (node) => `${String(node.className?.baseVal ?? node.className).split(" ").pop() || node.tagName.toLowerCase()} «${node.textContent.trim().replace(/\s+/g, " ").slice(0, 40)}»`;
  const skipped = (node) => node.closest('[aria-hidden="true"], [inert], [hidden], svg, select') || !node.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  /** Text for the screen reader, or a row that scrolls or folds inside `frame`. */
  const inside = (node, frame) => {
    for (let at = node; at && at !== frame && at !== document.body; at = at.parentElement) {
      const style = getComputedStyle(at);
      if (style.clipPath !== "none" || style.clip !== "auto" || /auto|scroll|hidden|clip/.test(style.overflowX)) return true;
    }
    return false;
  };
  const forReader = (node) => { for (let at = node; at && at !== document.body; at = at.parentElement) { const style = getComputedStyle(at); if (style.clipPath !== "none" || style.clip !== "auto") return true; } return false; };
  const bordered = (style) => (parseFloat(style.borderLeftWidth) > 0 && parseFloat(style.borderRightWidth) > 0) || style.borderImageSource !== "none";
  for (const node of document.body.querySelectorAll("*")) {
    if (skipped(node)) continue;
    const box = node.getBoundingClientRect();
    if (box.width < 2 && node.scrollWidth > 20 && node.textContent.trim() && !/contents|inline/.test(getComputedStyle(node).display) && !forReader(node)) { found.push(`squashed  ${name(node)}`); continue; }
    if (![...node.childNodes].some((child) => child.nodeType === 3 && child.textContent.trim())) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const text = range.getBoundingClientRect();
    let frame = node;
    while (frame !== document.body && !bordered(getComputedStyle(frame))) frame = frame.parentElement;
    if (frame === document.body || inside(node, frame)) continue;
    const edge = frame.getBoundingClientRect();
    const out = Math.round(Math.max(edge.left - text.left, text.right - edge.right));
    if (edge.width > 20 && out > 2) found.push(`outside   ${out} px ${name(node)}`);
  }
  return [...new Set(found)];
}

const browser = await chromium.launch();
const jobs = paths.flatMap((path) => widths.map((width) => ({ path, width })));
let broken = 0;
async function work() {
  for (let job; (job = jobs.shift()); ) {
    const touch = job.width < 1000;
    const context = await browser.newContext({ viewport: { width: job.width, height: 900 }, isMobile: touch, hasTouch: touch });
    const page = await context.newPage();
    let found;
    try {
      const response = await page.goto(base.replace(/\/+$/, "") + job.path, { waitUntil: "load", timeout: 60_000 });
      // Blocks below the window are laid out too.
      await page.addStyleTag({ content: "* { content-visibility: visible !important; }" });
      await page.waitForTimeout(400);
      found = response.ok() ? await page.evaluate(inspect) : [`status    ${response.status()}`];
    } catch (error) { found = [`load      ${String(error).split("\n")[0].slice(0, 120)}`]; }
    await context.close();
    if (found.length) broken++;
    console.log(`${found.length ? "FAIL" : "ok  "} ${job.width} ${job.path}`);
    for (const line of found.slice(0, 6)) console.log(`       ${line}`);
    if (found.length > 6) console.log(`       and ${found.length - 6} more`);
  }
}
await Promise.all(Array.from({ length: +options.pool }, work));
await browser.close();
if (broken) console.error(`${broken} of ${paths.length * widths.length} broken`);
process.exit(broken ? 1 : 0);
