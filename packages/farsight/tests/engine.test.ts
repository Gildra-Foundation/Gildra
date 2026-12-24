import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { areaAt, areaCentre, areaShare, type Area } from "../src/area";
import { toAtlas, zoomAt, type Camera } from "../src/camera";
import { layerGroups, placeKeys } from "../src/compose";
import { applyGrade, colourStats, IDENTITY, transfer } from "../src/grade";
import { wheelKind } from "../src/input";
import { blurGroups, blurKey, blurOf, blurRadiusCss, desatOf, dimOf, radiusOfKey, vignetteOf, featherOf, layerScale, levelFor, maskFeatherOf, maxScaleOf, rubber, RUBBER, sharpenOf, terrainAlphaOf, upscaleOf } from "../src/lod";
import type { AtlasMap, Rect } from "../src/maps";
import { FOCUS_FADE, FOCUS_IN, FOCUS_OUT, MAX_AHEAD, NOTCH_LOG, SLOW_FRAME, TAU_NOTCH, TAU_SMOOTH, ZOOM_DONE, fadeOut, gather, holdFocus, spend, wheelLog } from "../src/motion";
import { decorBoxes, labelBoxes } from "../src/painted";
import { isRectMask, paperColour } from "../src/paper";
import { placeMaps, versioned } from "../src/placeMaps";
import { blurRgb, fillBoxes, toneImage } from "../src/tone";
import type { DrawnMap } from "../src/types";

const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

describe("LOD", () => {
  it("measures magnification in CSS px per art texel", () => {
    assert.equal(upscaleOf(1000, { width: 1000 }), 1);
    assert.equal(upscaleOf(5500, { width: 1000 }), 5.5);
  });

  it("keeps maps up to 1.5× sharp and blurs, dims and greys them more the more they are magnified", () => {
    for (const u of [0.3, 1, 1.5]) assert.equal(blurOf(u), 0, `blur at ${u}`);
    assert.equal(dimOf(1.5), 0);
    let prev = 0;
    for (const u of [2, 3, 4, 4.8]) {
      const b = blurOf(u);
      assert.ok(b > prev, `blur grows at ${u}`);
      prev = b;
    }
    assert.equal(blurOf(25), 1);
    assert.ok(dimOf(25) > 0.4 && dimOf(25) <= 0.46);
    assert.ok(desatOf(25) > 0.3 && desatOf(25) <= 0.36);
    // An ancestor 10–25× magnified (a continent behind a city) is a soft backdrop, never raw texels.
    assert.ok(blurOf(10) > 0.95);
  });

  it("chooses the smallest pyramid level that is not magnified by more than 10%", () => {
    const art = { width: 1002, maxZoom: 2 };
    assert.equal(levelFor(art, 200), 0); // 251 px wide level 0
    assert.equal(levelFor(art, 300), 1); // 501
    assert.equal(levelFor(art, 600), 2);
    assert.equal(levelFor(art, 5000), 2); // never past the native size
    // Inside a blurred layer 8× smaller the same picture needs a coarser level.
    assert.equal(levelFor({ width: 3840, maxZoom: 4 }, 27000 / 8), 4);
    assert.equal(levelFor({ width: 3840, maxZoom: 4 }, 1000 / 8), 0);
  });

  it("picks an offscreen scale that leaves a small blur in the smaller picture", () => {
    assert.equal(layerScale(1), 2);
    assert.equal(layerScale(10), 4);
    assert.equal(layerScale(44), 16);
    assert.equal(layerScale(400), 64);
    for (const r of [7, 13, 20, 30]) assert.ok(r / layerScale(r) <= 3 && r / layerScale(r) >= 1.5, `radius ${r}`);
  });

  it("groups consecutive out-of-focus maps of close strength into one pass", () => {
    assert.deepEqual(blurGroups([1, 0.95, 0.4, 0.38, 0, 0.5]).map((g) => [g.from, g.to]), [[0, 1], [2, 3], [4, 4], [5, 5]]);
    const groups = blurGroups([0, 0.01]);
    assert.ok(groups.every((g) => g.blur === 0));
  });

  it("feathers a maskless map by at least 6% of its smaller side, a masked one thinly", () => {
    assert.ok(featherOf(1000, 600, 1) >= 36);
    assert.ok(featherOf(40, 30, 2) >= 12);
    assert.ok(maskFeatherOf(1000, 600, 1) < featherOf(1000, 600, 1) / 3);
  });

  it("limits zoom to 1.6× the art's own size, 2× the terrain's texel density over terrain, and fades terrain in past the art", () => {
    close(maxScaleOf({ width: 1000 }, 0.01), 160000);
    const terrain = { art: { width: 16384 }, frame: [0, 0, 0.05, 0.05] as [number, number, number, number] };
    close(maxScaleOf({ width: 1000 }, 0.01, terrain), 16384 / 0.05 * 2);
    assert.equal(terrainAlphaOf(1), 0);
    assert.equal(terrainAlphaOf(1.3), 0);
    assert.ok(terrainAlphaOf(1.7) > 0 && terrainAlphaOf(1.7) < 1);
    assert.equal(terrainAlphaOf(2.2), 1);
  });

  it("puts the terrain's encoding version into its URLs (a re-encode reaches every cache)", () => {
    assert.equal(versioned("/ground/12/{z}/{x}_{y}.webp", "q85-20261109"), "/ground/12/{z}/{x}_{y}.webp?v=q85-20261109");
    assert.equal(versioned("/ground/12/index.json?a=1", "q85"), "/ground/12/index.json?a=1&v=q85");
    assert.equal(versioned("/x.webp", undefined), "/x.webp");
    assert.equal(versioned("/x.webp", "bad value"), "/x.webp");
    const art = { width: 100, height: 100, tileSize: 256, maxZoom: 0, url: "/tiles/1/{z}/{x}_{y}.webp" };
    const terrain = { url: "/ground/1/{z}/{x}_{y}.webp", index: "/ground/1/index.json", tileSize: 256, width: 512, height: 512, maxZoom: 1, rect: [0, 0, 1, 1] as Rect };
    const placed = placeMaps([{ id: 1, type: "continent", name: "One", parentId: null, rectInParent: null, art, terrain }], { terrainVersion: "q85" }).get(1)?.terrain;
    assert.equal(placed?.art.url, "/ground/1/{z}/{x}_{y}.webp?v=q85");
    assert.equal(placed?.index, "/ground/1/index.json?v=q85");
  });

  it("sharpens only a picture magnified past its finest level, mildly", () => {
    assert.equal(sharpenOf(1), 0);
    assert.ok(sharpenOf(1.6) > 0 && sharpenOf(1.6) < sharpenOf(2));
    assert.ok(sharpenOf(4) <= 0.45 + 1e-9);
  });

  it("turns zoom past a limit into a small, ever harder rubber band", () => {
    assert.equal(rubber(0), 0);
    assert.ok(rubber(0.05) > 0 && rubber(0.05) < 0.05);
    assert.ok(rubber(10) <= RUBBER + 1e-9 && rubber(10) > RUBBER * 0.99);
    assert.ok(rubber(-0.3) < 0 && Math.abs(rubber(-0.3)) < RUBBER);
    // Ever harder: the second half of a push moves the view less than the first.
    assert.ok(rubber(0.2) - rubber(0.1) < rubber(0.1));
  });

  it("reads a map's own land from its mask: the point on it, and a point deep inside a crescent", () => {
    // A 10×10 mask: white crescent along the left and bottom edges (a zone wrapped round a neighbour).
    const w = 10, h = 10, values = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) values[y * w + x] = x < 4 || y >= 6 ? 1 : 0;
    const area: Area = { w, h, values };
    assert.ok(areaAt(area, 0.1, 0.1) > 0.5);
    assert.ok(areaAt(area, 0.8, 0.2) < 0.5);
    assert.equal(areaAt(area, 1.2, 0.5), 0);
    close(areaShare(area), 0.64);
    const c = areaCentre(area);
    assert.ok(c && areaAt(area, c[0], c[1]) > 0.5, "the centre lies on the land");
    // The rectangle's middle is NOT on the land: the area centre is what the reader should aim at.
    assert.ok(areaAt(area, 0.5, 0.5) < 0.5);
    assert.equal(areaCentre({ w: 2, h: 2, values: new Float32Array(4) }), null);
  });

  it("grades the terrain toward the painted map's mean land colour by a gain, part of the way", () => {
    const pic = (rgb: [number, number, number], n = 64) => { const d = new Uint8ClampedArray(n * 4); for (let i = 0; i < n; i++) d.set([...rgb, 255], i * 4); return d; };
    const ground = colourStats(pic([60, 90, 50]), 8, 8);
    const painted = colourStats(pic([150, 120, 80]), 8, 8);
    const g = transfer(ground, painted, 0.5);
    assert.deepEqual(g.add, [0, 0, 0]);
    const out = applyGrade(g, [60 / 255, 90 / 255, 50 / 255]);
    // Warmer and lighter, not all the way, darks stay dark (a pure gain).
    assert.ok(out[0] > 60 / 255 && out[0] < 150 / 255);
    assert.deepEqual(applyGrade(g, [0, 0, 0]), [0, 0, 0]);
    // Gains are bounded.
    for (const k of g.mul) assert.ok(k >= 1 + (0.75 - 1) * 0.5 - 1e-9 && k <= 1 + (1.45 - 1) * 0.5 + 1e-9);
    // Water-coloured and see-through pixels are left out; too few pixels give no grade.
    assert.equal(colourStats(pic([20, 60, 160]), 8, 8).n, 0);
    assert.deepEqual(transfer(colourStats(pic([60, 90, 50], 4), 2, 2), painted), IDENTITY);
  });

  it("tells a wheel notch from a trackpad scroll and a pinch", () => {
    assert.equal(wheelKind(1, 0, 3, false), "notch");
    assert.equal(wheelKind(0, 0, 100, false), "notch");
    assert.equal(wheelKind(0, 0, -120, false), "notch");
    assert.equal(wheelKind(0, 0, 4.5, false), "trackpad");
    assert.equal(wheelKind(0, 1.2, 30, false), "trackpad");
    assert.equal(wheelKind(0, 0, 3.2, true), "pinch");
  });

  it("tells a soft-rectangle mask from a place's shape and finds the bare sheet's colour", () => {
    const w = 40, h = 30;
    const rect = Array.from({ length: w * h }, (_, i) => { const x = i % w, y = (i / w) | 0; const e = Math.min(x, w - 1 - x, y, h - 1 - y); return Math.min(1, e / 3); });
    assert.equal(isRectMask(rect, w, h), true);
    const shape = rect.map((v, i) => ((i % w) > w * 0.6 ? 0 : v));
    assert.equal(isRectMask(shape, w, h), false);
    const px = new Uint8Array(w * h * 4);
    for (let i = 0; i < w * h; i++) { px.set([200, 170, 120, 255], i * 4); }
    for (let y = 10; y < 20; y++) for (let x = 12; x < 28; x++) px.set([90, 40, 30, 255], (y * w + x) * 4);
    const paper = paperColour(px, w, h);
    assert.ok(paper);
    assert.deepEqual(paper.map((v) => Math.round(v * 255)), [200, 170, 120]);
  });
});

describe("camera motion", () => {
  /** The engine's eased zoom: `log` spent over `ms` at a frame interval, around a screen point. */
  const glide = (log: number, frame: number, ms: number, tau = TAU_NOTCH, at: [number, number] = [900, 500]) => {
    let camera: Camera = { x: 0.5, y: 0.33, scale: 2000 };
    let left = log;
    const [ax, ay] = toAtlas(camera, 1440, 900, at[0], at[1]);
    let drift = 0;
    for (let t = 0; t < ms; t += frame) {
      const [step, rest] = spend(left, frame, tau);
      left = rest;
      camera = zoomAt(camera, 1440, 900, at[0], at[1], Math.exp(step));
      const [bx, by] = toAtlas(camera, 1440, 900, at[0], at[1]);
      drift = Math.max(drift, Math.hypot(bx - ax, by - ay) * camera.scale);
    }
    return { camera, left, drift };
  };

  it("eases the wheel's zoom the same at any frame rate", () => {
    const at30 = glide(NOTCH_LOG * 2, 1000 / 30, 400), at60 = glide(NOTCH_LOG * 2, 1000 / 60, 400), at144 = glide(NOTCH_LOG * 2, 1000 / 144, 400);
    // Same zoom reached after the same time (within the last partial frame), whatever the frame rate.
    close(Math.log(at60.camera.scale / 2000), Math.log(at144.camera.scale / 2000), 0.02);
    close(Math.log(at30.camera.scale / 2000), Math.log(at60.camera.scale / 2000), 0.03);
    // Splitting a frame in two spends exactly what the whole frame does.
    const [a, rest] = spend(1, 8, TAU_NOTCH), [b] = spend(rest, 8, TAU_NOTCH), [c] = spend(1, 16, TAU_NOTCH);
    close(a + b, c, 1e-12);
    // Most of a notch is spent within ~0.3 s, all of it within a second; nothing is left for ever.
    assert.ok(Math.abs(glide(NOTCH_LOG, 1000 / 60, 300).left) < NOTCH_LOG * 0.15);
    assert.ok(Math.abs(glide(NOTCH_LOG, 1000 / 60, 1000).left) < ZOOM_DONE);
    // A device drawing a frame every 200+ ms lands the zoom at once (no glide over seconds).
    assert.deepEqual(spend(0.3, SLOW_FRAME, TAU_NOTCH), [0.3, 0]);
    // A pinch follows closely.
    assert.ok(Math.abs(glide(0.3, 1000 / 60, 150, TAU_SMOOTH).left) < 0.3 * 0.05);
  });

  it("keeps the point under the cursor in place on every frame of the zoom", () => {
    for (const at of [[900, 500], [10, 890], [1430, 20]] as Array<[number, number]>) {
      const run = glide(MAX_AHEAD, 1000 / 60, 800, TAU_NOTCH, at);
      assert.ok(run.drift < 1e-6, `drift ${run.drift} px at ${at}`);
    }
  });

  it("normalises the wheel: a notch is ×1.3, a burst never more than ×3 ahead, a turn back stops at once", () => {
    close(wheelLog("notch", 100), -NOTCH_LOG);
    close(wheelLog("notch", -100), NOTCH_LOG);
    // Firefox lines (3 × 16 px) and a big step both stay within ½…3 notches.
    close(wheelLog("notch", 48), -NOTCH_LOG * 0.5);
    close(wheelLog("notch", -900), NOTCH_LOG * 3);
    assert.ok(Math.abs(wheelLog("pinch", -4)) < 0.1 && wheelLog("pinch", -4) > 0);
    assert.ok(Math.abs(wheelLog("trackpad", 6)) < 0.05);
    let left = 0;
    for (let i = 0; i < 20; i++) left = gather(left, NOTCH_LOG);
    close(left, MAX_AHEAD);
    close(gather(left, -NOTCH_LOG), -NOTCH_LOG);
    assert.equal(wheelLog("notch", 0), 0);
  });

  it("changes the map in view with hysteresis and cross-fades the picture", () => {
    const current = { id: 1, alpha: 1, under: true };
    // Down into a child only once it is clearly open, and never while zooming out.
    assert.equal(holdFocus(current, { id: 2, alpha: FOCUS_IN - 0.05 }, "deeper", 1), 1);
    assert.equal(holdFocus(current, { id: 2, alpha: FOCUS_IN + 0.01 }, "deeper", 1), 2);
    assert.equal(holdFocus(current, { id: 2, alpha: FOCUS_IN + 0.01 }, "deeper", 0), 2);
    assert.equal(holdFocus(current, { id: 2, alpha: 0.9 }, "deeper", -1), 1);
    // Up only by zooming out once the map in view has clearly faded — not while zooming in, not at rest
    // (continents may fill most of the world map: barely open, yet the one the reader is in).
    assert.equal(holdFocus({ id: 2, alpha: FOCUS_OUT + 0.05, under: true }, { id: 1, alpha: 1 }, "above", -1), 2);
    assert.equal(holdFocus({ id: 2, alpha: FOCUS_OUT - 0.01, under: true }, { id: 1, alpha: 1 }, "above", -1), 1);
    assert.equal(holdFocus({ id: 2, alpha: 0.1, under: true }, { id: 1, alpha: 1 }, "above", 1), 2);
    assert.equal(holdFocus({ id: 2, alpha: 0.1, under: true }, { id: 1, alpha: 1 }, "above", 0), 2);
    // Left the view (panned away): up at once.
    assert.equal(holdFocus({ id: 2, alpha: 0.9, under: false }, { id: 1, alpha: 1 }, "above", 0), 1);
    // Beside it (another zone): only once the point has left the current one; nothing held: the candidate.
    assert.equal(holdFocus(current, { id: 3, alpha: 0.9 }, "other", 1), 1);
    assert.equal(holdFocus({ id: 1, alpha: 1, under: false }, { id: 3, alpha: 0.55 }, "other", 0), 3);
    assert.equal(holdFocus(null, { id: 3, alpha: 0.55 }, "deeper"), 3);
    // The band between the two thresholds holds either way: no flip-flop.
    for (const a of [FOCUS_OUT + 0.01, 0.5, FOCUS_IN - 0.01]) {
      assert.equal(holdFocus({ id: 1, alpha: 1, under: true }, { id: 2, alpha: a }, "deeper", 1), 1);
      assert.equal(holdFocus({ id: 2, alpha: a, under: true }, { id: 1, alpha: 1 }, "above", -1), 2);
    }
    assert.equal(fadeOut(0), 1);
    assert.equal(fadeOut(FOCUS_FADE), 0);
    assert.ok(fadeOut(FOCUS_FADE / 2) > 0.45 && fadeOut(FOCUS_FADE / 2) < 0.55);
    assert.ok(FOCUS_FADE >= 250 && FOCUS_FADE <= 400);
  });
});

describe("depth backdrop and painted boxes", () => {
  it("blurs a far magnified backdrop wider than its magnified texels, up to a calm wash", () => {
    assert.equal(blurRadiusCss(0, 30), 0);
    for (const u of [6, 10, 20]) assert.ok(blurRadiusCss(blurOf(u), u) >= u * 7, `radius at ${u}×`);
    assert.equal(blurRadiusCss(1, 80), 200, "capped");
    assert.ok(vignetteOf(1.5) === 0 && vignetteOf(12) > 0.25);
  });

  it("groups blurs by radius and gets the radius back", () => {
    for (const r of [4, 30, 120]) assert.ok(Math.abs(radiusOfKey(blurKey(r)) - r) < 1e-6);
    assert.equal(blurKey(0), 0);
    const groups = blurGroups([blurKey(100), blurKey(120), blurKey(8), 0]);
    assert.deepEqual(groups.map((g) => [g.from, g.to]), [[0, 1], [2, 2], [3, 3]]);
  });

  it("reads painted words and decor as boxes or objects naming the map they label", () => {
    assert.deepEqual(labelBoxes({ paintedLabels: [[0.1, 0.1, 0.2, 0.2]] }), [{ box: [0.1, 0.1, 0.2, 0.2] }]);
    assert.deepEqual(labelBoxes({ paintedLabels: [{ box: [0.1, 0.1, 0.2, 0.2], labelFor: 84 }, { rect: [0, 0, 1, 1], labelFor: "85" }, { box: [0.5, 0.5, 0.4, 0.6] }] as never }),
      [{ box: [0.1, 0.1, 0.2, 0.2], for: 84 }, { box: [0, 0, 1, 1], for: 85 }]);
    assert.deepEqual(decorBoxes({ decor: [[0.9, 0.9, 1, 1]] }), [{ box: [0.9, 0.9, 1, 1] }]);
    // r5 data: the plaque (word with its banner) and a patch of the ground under it; era-only targets stay unbound.
    assert.deepEqual(labelBoxes({ paintedLabels: [{ box: [0.2, 0.2, 0.3, 0.25], plaque: [0.15, 0.18, 0.35, 0.27], labelFor: 84, patch: "/patches/x/1.webp" }, { box: [0.1, 0.1, 0.2, 0.2], plaque: [0.1, 0.1, 0.2, 0.2], labelFor: "old-city" }] as never }),
      [{ box: [0.2, 0.2, 0.3, 0.25], for: 84, plaque: [0.15, 0.18, 0.35, 0.27], patch: "/patches/x/1.webp" }, { box: [0.1, 0.1, 0.2, 0.2], plaque: [0.1, 0.1, 0.2, 0.2] }]);
    assert.deepEqual(decorBoxes({ decor: [{ box: [0, 0, 0.2, 0.3], kind: "crest" }] }), [{ box: [0, 0, 0.2, 0.3], kind: "crest" }]);
    assert.deepEqual(decorBoxes({}), []);
  });
});

describe("backdrop (tone)", () => {
  const picture = (w: number, h: number, paint: (x: number, y: number) => [number, number, number]) => {
    const data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r, g, b] = paint(x, y); data.set([r, g, b, 255], (y * w + x) * 4); }
    return data;
  };
  it("fills a word's box from the ground around it", () => {
    // Green ground with a black word in the middle.
    const w = 64, h = 40;
    const data = picture(w, h, (x, y) => (x >= 20 && x < 44 && y >= 16 && y < 24 ? [0, 0, 0] : [40, 160, 60]));
    fillBoxes(data, w, h, [[20 / w, 16 / h, 44 / w, 24 / h]]);
    for (let y = 16; y < 24; y++) for (let x = 20; x < 44; x++) {
      const i = (y * w + x) * 4;
      assert.deepEqual([data[i], data[i + 1], data[i + 2]], [40, 160, 60]);
    }
  });
  it("blends the fill between different grounds and leaves the rest as it was", () => {
    const w = 32, h = 32;
    const data = picture(w, h, (x) => (x < 16 ? [200, 0, 0] : [0, 0, 200]));
    const before = data.slice();
    fillBoxes(data, w, h, [[12 / w, 12 / h, 20 / w, 20 / h]], 0);
    const at = (x: number, y: number) => data[(y * w + x) * 4];
    assert.equal(at(2, 2), before[(2 * w + 2) * 4]);
    assert.ok(at(12, 16) > at(19, 16), "the red side stays redder");
    for (let i = 3; i < data.length; i += 4) assert.equal(data[i], 255);
  });
  it("washes out fine stripes (a magnified sea's lines) and keeps the average colour", () => {
    const w = 64, h = 64;
    const data = picture(w, h, (_x, y) => (y % 2 ? [0, 0, 0] : [200, 200, 200]));
    blurRgb(data, w, h, 2);
    const row = (y: number) => data[(y * w + 32) * 4];
    assert.ok(Math.abs(row(31) - row(32)) < 12, "no stripes left");
    assert.ok(Math.abs(row(32) - 100) < 12);
  });
  it("without word boxes washes out much more", () => {
    const w = 100, h = 60;
    const word = (x: number, y: number): [number, number, number] => (x >= 40 && x < 60 && y >= 25 && y < 35 ? [0, 0, 0] : [180, 180, 180]);
    const blind = picture(w, h, word), known = picture(w, h, word);
    toneImage(blind, w, h, null);
    toneImage(known, w, h, [[0.4, 25 / 60, 0.6, 35 / 60]]);
    const centre = (data: Uint8ClampedArray) => data[(30 * w + 50) * 4];
    assert.ok(centre(known) > 170, "the word is gone where its box is known");
    assert.ok(centre(blind) > 60, "an unknown word is washed out into the ground");
  });
});

describe("composition rules", () => {
  const drawn = (role: DrawnMap["role"]) => ({ role } as DrawnMap);
  it("gathers sharp neighbours (and the children of the map in view) into one flat layer each", () => {
    const list = [drawn("ancestor"), drawn("neighbour"), drawn("neighbour"), drawn("neighbour"), drawn("focus"), drawn("child"), drawn("child")];
    const groups = layerGroups(list.map((_, i) => ({ from: i, to: i, blur: 0 })), list);
    assert.deepEqual(groups, [
      { from: 0, to: 0, blur: 0 }, { from: 1, to: 3, blur: 0, flat: true }, { from: 4, to: 4, blur: 0 }, { from: 5, to: 6, blur: 0, flat: true },
    ]);
  });
  it("never shares a blurred layer between a backdrop and the maps over it", () => {
    const list = [drawn("ancestor"), drawn("ancestor"), drawn("neighbour"), drawn("neighbour")];
    assert.deepEqual(layerGroups([{ from: 0, to: 3, blur: 0.3 }], list), [{ from: 0, to: 1, blur: 0.3 }, { from: 2, to: 3, blur: 0.3 }]);
  });
  it("a lone neighbour needs no layer", () => {
    const list = [drawn("ancestor"), drawn("neighbour"), drawn("focus")];
    assert.deepEqual(layerGroups(list.map((_, i) => ({ from: i, to: i, blur: 0 })), list).map((g) => Boolean(g.flat)), [false, false, false]);
  });
  it("knows two pictures of one place by name or by the data's samePlace link", () => {
    const map = (id: number, name: string, samePlace?: number) => ({ id, name, depth: 3, ...(samePlace ? { samePlace } : {}) } as AtlasMap);
    const shared = (a: AtlasMap, b: AtlasMap) => placeKeys(a).some((key) => placeKeys(b).includes(key));
    assert.ok(shared(map(249, "The Reach"), map(1527, "The Reach")));
    assert.ok(shared(map(390, "The Vale"), map(1530, "The Vale, burning", 390)));
    assert.ok(!shared(map(1, "Red Coast"), map(10, "Dry Plains")));
    assert.deepEqual(placeKeys({ id: 947, name: "World", depth: 0 } as AtlasMap), []);
  });
});
