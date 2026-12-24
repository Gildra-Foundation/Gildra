#!/usr/bin/env node
// Paints the demo's invented world: every map is the same land seen from another height, cut into PNG tiles in
// demo/public/world (not committed), with demo/public/world/maps.json for the page. No dependencies, about 20 s.
//   node demo/make-world.mjs [--once]     --once: only when it is not painted yet
import fs from "node:fs";
import path from "node:path";
import { crc32, deflateSync } from "node:zlib";
import { isMainThread, parentPort, Worker } from "node:worker_threads";

const out = path.join(import.meta.dirname, "public/world");
const TILE = 256, W = 1152, H = 768, MAX_ZOOM = 3;

/* ---------- the land: heights over one plane, 0..1 across a world ---------- */
const hash = (x, y, seed) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 974711)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const noise = (x, y, seed) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const a = hash(xi, yi, seed), b = hash(xi + 1, yi, seed), c = hash(xi, yi + 1, seed), d = hash(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Rough ground from big shapes down to what one pixel can show. */
function rough(x, y, seed, pixel) {
  let sum = 0, amp = 0.5;
  for (let f = 5, i = 0; i < 12 && f * pixel < 0.6; i++, f *= 2.03, amp *= 0.47) sum += amp * (noise(x * f, y * f, seed + i * 17) - 0.5);
  return sum;
}
/** `isles`: [x, y, radius x, radius y] of each continent. */
const height = (world, x, y, pixel) => {
  let base = -0.5;
  for (const [cx, cy, rx, ry] of world.isles) base = Math.max(base, Math.min(0.13, 0.34 * (1 - Math.hypot((x - cx) / rx, (y - cy) / ry))));
  return base + rough(x, y, world.seed, pixel) * 0.95;
};

const WORLDS = {
  2: { seed: 11, isles: [[0.3, 0.33, 0.27, 0.27], [0.74, 0.42, 0.21, 0.24]], low: [139, 151, 92], high: [178, 148, 104], peak: [236, 226, 205], sea: [58, 98, 112], deep: [32, 62, 82], town: [0.262, 0.318, 0.012] },
  3: { seed: 47, isles: [[0.48, 0.33, 0.36, 0.26]], low: [112, 124, 138], high: [134, 118, 148], peak: [232, 234, 244], sea: [52, 62, 98], deep: [26, 30, 58], town: null },
};

/** Roofs and lanes of a town, 0 outside its wall. */
function town([cx, cy, r], x, y) {
  const d = Math.hypot(x - cx, y - cy) / r;
  if (d > 1.06) return null;
  if (d > 0.98) return [92, 80, 70];
  const s = 13, gx = ((x - cx) / r) * s, gy = ((y - cy) / r) * s, xi = Math.floor(gx), yi = Math.floor(gy);
  let first = 9, second = 9, who = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const px = xi + i + 0.15 + hash(xi + i, yi + j, 5) * 0.7, py = yi + j + 0.15 + hash(xi + i, yi + j, 6) * 0.7, at = Math.hypot(gx - px, gy - py);
    if (at < first) { second = first; first = at; who = hash(xi + i, yi + j, 7); } else if (at < second) second = at;
  }
  if (second - first < 0.13 || who < 0.12) return [201, 184, 150];
  return mix([152, 84, 62], [118, 98, 92], who);
}

/* ---------- pictures ---------- */
/** The land inside a rect of a world's plane (x and y both in shares of the world's width). */
function paintLand(world, [x0, y0, x1], level = 0) {
  const px = Buffer.alloc(W * H * 3), pixel = (x1 - x0) / W;
  const heights = new Float32Array((W + 1) * (H + 1));
  for (let j = 0, i = 0; j <= H; j++) for (let k = 0; k <= W; k++, i++) heights[i] = height(world, x0 + k * pixel, y0 + j * pixel, pixel) - level;
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 3) {
    const at = j * (W + 1) + k, e = heights[at], dx = (heights[at + 1] - e) / pixel, dy = (heights[at + W + 1] - e) / pixel;
    const x = x0 + k * pixel, y = y0 + j * pixel, slope = Math.hypot(dx, dy);
    let rgb;
    if (e > 0) {
      // Woods and open country lie in patches; heights turn to rock, then snow.
      const open = clamp(smooth(0.42, 0.62, noise(x * 9, y * 9, world.seed + 3)) * 0.85 + smooth(0.14, 0.24, e) * 0.6);
      rgb = mix(mix(world.low, world.high, open), world.peak, smooth(0.27, 0.4, e));
      const light = clamp(0.96 - (dx + dy) * 0.032, 0.68, 1.18);
      rgb = rgb.map((v) => v * light);
      const roofs = world.town && town(world.town, x, y);
      if (roofs) rgb = roofs.map((v) => v * (0.9 + light * 0.1));
    } else {
      rgb = mix(world.sea, world.deep, smooth(0, 0.3, -e));
      // Engraved lines along the shore.
      const off = -e / Math.max(slope, 0.4) / pixel;
      if (off < 26 && off % 7 < 1.3) rgb = mix(rgb, [190, 205, 200], 0.32 * (1 - off / 26));
    }
    if (Math.abs(e) / Math.max(slope, 0.2) < pixel * 1.1) rgb = [58, 46, 38];
    // Paper.
    const grain = 0.965 + 0.05 * hash(k, j, 3) + 0.05 * (noise(k / 90, j / 90, 8) - 0.5);
    px[i] = clamp(rgb[0] * grain, 0, 255); px[i + 1] = clamp(rgb[1] * grain, 0, 255); px[i + 2] = clamp(rgb[2] * grain, 0, 255);
  }
  return px;
}

/** The chart of worlds: stars, and each world as a disc at its rect. */
function paintChart(worlds) {
  const px = Buffer.alloc(W * H * 3);
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 3) {
    const cloud = 0.5 + rough(k / W, j / W, 1, 1 / W) * 1.3;
    let rgb = mix([14, 16, 30], [52, 40, 78], smooth(0.4, 0.9, cloud));
    const star = hash(k, j, 9);
    if (star > 0.9987) rgb = mix(rgb, [240, 236, 220], 0.4 + 0.6 * hash(k, j, 10));
    for (const { world, rect: [x0, y0, x1, y1] } of worlds) {
      const cx = ((x0 + x1) / 2) * W, cy = ((y0 + y1) / 2) * H, r = ((y1 - y0) * H) / 2, d = Math.hypot(k - cx, j - cy) / r;
      if (d < 1) {
        const x = 0.5 + (k - cx) / r / 3, y = 0.333 + (j - cy) / r / 3, e = height(world, x, y, 0.004);
        rgb = (e > 0 ? mix(world.low, world.high, smooth(0, 0.2, e)) : world.sea).map((v) => v * (1.05 - d * d * 0.6));
      } else rgb = mix(rgb, [150, 170, 220], 0.5 * Math.exp(-(d - 1) * 9));
    }
    px[i] = rgb[0]; px[i + 1] = rgb[1]; px[i + 2] = rgb[2];
  }
  return px;
}

/** A zone's own land (white): where its middle is the nearest, with a wavering border. */
function paintMask(world, [x0, y0, x1], own, all, size = 384) {
  const w = size, h = Math.round((size * H) / W), px = Buffer.alloc(w * h * 3), pixel = (x1 - x0) / w;
  for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 3) {
    const x = x0 + k * pixel, y = y0 + j * pixel;
    const sx = x + (noise(x * 60, y * 60, 21) - 0.5) * 0.02, sy = y + (noise(x * 60, y * 60, 22) - 0.5) * 0.02;
    const off = ([cx, cy]) => Math.hypot(sx - cx, sy - cy);
    const border = Math.min(...all.filter((c) => c !== own).map(off)) - off(own);
    const edge = Math.min(k, w - 1 - k, j, h - 1 - j) / 14;
    px.fill(Math.round(255 * smooth(-0.003, 0.003, border) * clamp(edge) * smooth(-0.1, -0.05, height(world, x, y, pixel))), i, i + 3);
  }
  return { px, w, h };
}

/* ---------- PNG ---------- */
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]), head = Buffer.alloc(4), tail = Buffer.alloc(4);
  head.writeUInt32BE(data.length); tail.writeUInt32BE(crc32(body));
  return Buffer.concat([head, body, tail]);
};
function png(file, px, w, h) {
  const rows = Buffer.alloc((w * 3 + 1) * h), head = Buffer.alloc(13);
  // Each row as differences from the pixel to the left: half the size of plain rows.
  for (let y = 0; y < h; y++) {
    const to = y * (w * 3 + 1), from = y * w * 3;
    rows[to] = 1;
    for (let i = 0; i < w * 3; i++) rows[to + 1 + i] = px[from + i] - (i < 3 ? 0 : px[from + i - 3]);
  }
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 2, 0, 0, 0], 8);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(rows, { level: 6 })), chunk("IEND", Buffer.alloc(0))]));
}
const half = (px, w, h) => {
  const nw = w / 2, nh = h / 2, to = Buffer.alloc(nw * nh * 3);
  for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) for (let c = 0; c < 3; c++) {
    const i = (y * 2 * w + x * 2) * 3 + c;
    to[(y * nw + x) * 3 + c] = (px[i] + px[i + 3] + px[i + w * 3] + px[i + w * 3 + 3]) >> 2;
  }
  return to;
};
/** A picture as its pyramid of tiles. */
function pyramid(folder, px) {
  for (let z = MAX_ZOOM, w = W, h = H; z >= 0; z--, px = half(px, w, h), w /= 2, h /= 2) {
    for (let ty = 0; ty * TILE < h; ty++) for (let tx = 0; tx * TILE < w; tx++) {
      const tw = Math.min(TILE, w - tx * TILE), th = Math.min(TILE, h - ty * TILE), tile = Buffer.alloc(tw * th * 3);
      for (let y = 0; y < th; y++) px.copy(tile, y * tw * 3, ((ty * TILE + y) * w + tx * TILE) * 3, ((ty * TILE + y) * w + tx * TILE + tw) * 3);
      png(path.join(out, folder, String(z), `${tx}_${ty}.png`), tile, tw, th);
    }
  }
}

/* ---------- the maps ---------- */
/** A box of the world's plane around a middle, of the pictures' shape. */
const around = ([x, y], width) => [x - width / 2, y - (width * H) / W / 2, x + width / 2, y + (width * H) / W / 2];
/** `box` (plane) as a share of the parent's box. */
const inside = (box, [x0, y0, x1, y1]) => [(box[0] - x0) / (x1 - x0), (box[1] - y0) / (y1 - y0), (box[2] - x0) / (x1 - x0), (box[3] - y0) / (y1 - y0)];
const PLANE = [0, 0, 1, H / W];
const CHART = { 2: [0.1, 0.24, 0.48, 0.62], 3: [0.56, 0.42, 0.88, 0.74] };
const LANDS = [
  { id: 4, world: 2, name: "Hollowmere", box: around([0.3, 0.33], 0.56), zones: [
    [10, "Lantern Coast", [0.2, 0.3]], [11, "The Quiet Fells", [0.32, 0.22]], [12, "Ember Reach", [0.39, 0.34]], [13, "Saltmarsh", [0.28, 0.42]],
  ] },
  { id: 5, world: 2, name: "Sunder Isle", box: around([0.74, 0.42], 0.46), zones: [[14, "Glass Shore", [0.68, 0.38]], [15, "Thornwald", [0.79, 0.45]]] },
  { id: 6, world: 3, name: "The Pale Shelf", box: around([0.48, 0.33], 0.78), zones: [[16, "Rimefall", [0.34, 0.3]], [17, "Violet Steppe", [0.5, 0.38]], [18, "Last Harbour", [0.65, 0.3]]] },
];
const art = (folder) => ({ width: W, height: H, tileSize: TILE, maxZoom: MAX_ZOOM, url: `world/${folder}/{z}/{x}_{y}.png` });
const maps = [{ id: 1, type: "cosmic", name: "The Two Lamps", parentId: null, rectInParent: null, art: art(1) }];
/** The same maps before the sea rose: other pictures of the same places. */
const before = [];

/** Every picture to paint: its folder and how. */
const jobs = [["1", () => paintChart(Object.entries(CHART).map(([id, rect]) => ({ world: WORLDS[id], rect })))]];
const land = (folder, world, box, level) => jobs.push([String(folder), () => paintLand(world, box, level)]);
const BEFORE = -0.07;

for (const [id, name] of [[2, "Aurel"], [3, "Noct"]]) {
  land(id, WORLDS[id], PLANE);
  maps.push({ id, type: "world", name, parentId: 1, rectInParent: CHART[id], art: art(id) });
}
for (const { id, world: at, name, box, zones } of LANDS) {
  const world = WORLDS[at], middles = zones.map(([, , middle]) => middle);
  land(id, world, box);
  maps.push({ id, type: "continent", name, parentId: at, rectInParent: inside(box, PLANE), art: art(id) });
  if (id === 4) { land("before/4", world, box, BEFORE); before.push({ id, art: art("before/4") }); }
  for (const [zone, title, middle] of zones) {
    const own = around(middle, id === 6 ? 0.26 : 0.2);
    land(zone, world, own);
    jobs.push([`masks/${zone}`, () => paintMask(world, own, middle, middles)]);
    maps.push({ id: zone, type: "zone", name: title, parentId: id, rectInParent: inside(own, box), art: art(zone), mask: `world/masks/${zone}.png` });
    if (id === 4) { land(`before/${zone}`, world, own, BEFORE); before.push({ id: zone, art: art(`before/${zone}`) }); }
    if (zone === 10) {
      const city = around(world.town, 0.04);
      land(20, world, city);
      maps.push({ id: 20, type: "zone", name: "Lantern", parentId: zone, rectInParent: inside(city, own), art: art(20) });
    }
  }
}

if (isMainThread) {
  if (process.argv.includes("--once") && fs.existsSync(path.join(out, "maps.json"))) process.exit(0);
  fs.rmSync(out, { recursive: true, force: true });
  let next = 0;
  await Promise.all(Array.from({ length: 4 }, () => new Promise((done, fail) => {
    const worker = new Worker(new URL(import.meta.url));
    const give = () => { if (next < jobs.length) worker.postMessage(next++); else { worker.terminate(); done(); } };
    worker.on("message", give).on("error", fail);
    give();
  })));
  fs.writeFileSync(path.join(out, "maps.json"), JSON.stringify({ maps, before }));
  console.log(`${maps.length} maps in ${path.relative(process.cwd(), out)}`);
} else {
  parentPort.on("message", (index) => {
    const [folder, paint] = jobs[index], picture = paint();
    if (picture.px) png(path.join(out, `${folder}.png`), picture.px, picture.w, picture.h);
    else pyramid(folder, picture);
    parentPort.postMessage(null);
  });
}
