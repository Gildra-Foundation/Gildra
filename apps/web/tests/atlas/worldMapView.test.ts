import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { buildAtlasBundle, type AtlasMap } from "@/lib/wow/worldMap/bundle";
import type { EraRecord, MapRecord, PoiRecord } from "@/lib/wow/worldMap/types";
import { clipBox, overlap, placeBox, type Box } from "@/components/wow/worldMap/engine/camera";
import { CameraLimits } from "@/components/wow/worldMap/engine/cameraLimits";
import { collectMaps, outsideOf } from "@/components/wow/worldMap/engine/collect";
import { blurKeys, drawOrder, layOut } from "@/components/wow/worldMap/engine/compose";
import { FocusPicker } from "@/components/wow/worldMap/engine/focus";
import { FramePace } from "@/components/wow/worldMap/engine/framePace";
import { dragBand, throwSpeed } from "@/components/wow/worldMap/engine/gestures";
import { MapView } from "@/components/wow/worldMap/engine/mapView";
import { Once } from "@/components/wow/worldMap/engine/once";
import { isWithin, liesIn, mapSet, subtreeOf } from "@/components/wow/worldMap/engine/sets";
import { tileTest } from "@/components/wow/worldMap/engine/terrainIndex";
import { pictureTiles } from "@/components/wow/worldMap/engine/tiles";
import type { DrawnMap } from "@/components/wow/worldMap/engine/types";
import { mapAddress, readAddress } from "@/components/wow/worldMap/viewer/address";
import { eraIndex } from "@/components/wow/worldMap/viewer/eraIndex";
import { childAt, leadsTo, listedPlaces, overviewOf, trailOf, whereabouts } from "@/components/wow/worldMap/viewer/places";

const fixture = JSON.parse(readFileSync(new URL("../fixtures/world-map/engine.json", import.meta.url), "utf8")) as { maps: MapRecord[]; pois: PoiRecord[]; eras: EraRecord[] };
const bundle = buildAtlasBundle({ ...fixture, events: [] }, "en");
const base = mapSet("current", bundle.maps);
const COSMIC = 946, AZEROTH = 947, KALIMDOR = 12, DUROTAR = 1, ORGRIMMAR = 85;
const mapOf = (id: number) => base.maps.get(id) as AtlasMap;

/** A 1200 × 800 stage with a map shown whole and in view. */
function viewOf(id: number) {
  const view = new MapView(base, { alive: false, reducedMotion: false, insets: { top: 0, right: 0, bottom: 0, left: 0 } });
  view.width = 1200;
  view.height = 800;
  view.focusId = id;
  view.camera = view.fitWhole(mapOf(id));
  return view;
}
const land = { of: () => null, has: (map: AtlasMap, x: number, y: number) => x >= map.frame[0] && x <= map.frame[2] && y >= map.frame[1] && y <= map.frame[3] };

describe("world map view", () => {
  it("cuts, places and compares boxes", () => {
    const a: Box = [0, 0, 4, 4], b: Box = [2, 1, 6, 3];
    assert.deepEqual(clipBox(a, b), [2, 1, 4, 3]);
    assert.equal(overlap(a, b), 4);
    assert.equal(overlap(a, [5, 5, 6, 6]), 0);
    assert.deepEqual(placeBox([10, 10, 20, 30], [0.5, 0, 1, 0.5]), [15, 10, 20, 20]);
    assert.deepEqual(outsideOf(a, [2, -1, 9, 9]), [0, 0, 2, 4]);
    assert.equal(outsideOf(a, [-1, -1, 9, 9]), null);
  });

  it("knows what lies in a map, whatever level the data puts it on", () => {
    assert.ok(isWithin(base, DUROTAR, KALIMDOR) && !isWithin(base, KALIMDOR, DUROTAR));
    assert.ok(liesIn(mapOf(DUROTAR), mapOf(KALIMDOR)) && !liesIn(mapOf(KALIMDOR), mapOf(DUROTAR)));
    assert.ok(subtreeOf(base, KALIMDOR).has(DUROTAR) && !subtreeOf(base, DUROTAR).has(KALIMDOR));
    assert.equal(subtreeOf(base, -5).size, 0);
  });

  it("draws the map in view whole, the way up to it as backdrops under it", () => {
    const list = collectMaps(viewOf(DUROTAR), base, DUROTAR, () => false);
    assert.equal(list.focus?.id, DUROTAR);
    const { held, draws, exclude } = layOut(list, 1);
    assert.equal(held?.map.id, DUROTAR);
    assert.equal(held?.alpha, 1);
    assert.ok(exclude);
    const at = draws.findIndex((entry) => entry.role === "focus");
    draws.forEach((entry, i) => assert.equal(i < at, entry.role === "ancestor" || entry.role === "neighbour", String(entry.map.id)));
    assert.equal(draws.find((entry) => entry.map.id === KALIMDOR)?.role, "ancestor");
  });

  it("orders backdrops, neighbours, the map in view and its places, and gives neighbours one blur", () => {
    const entry = (role: DrawnMap["role"], id: number, more: Partial<DrawnMap> = {}) => ({ map: { ...mapOf(DUROTAR), id }, role, alpha: 1, screen: [0, 0, 1, 1], clip: [0, 0, 1, 1], upscale: 1, blur: 0, ...more }) as DrawnMap;
    const list = [entry("child", 4), entry("focus", 3), entry("neighbour", 2), entry("ancestor", 1)];
    assert.deepEqual(drawOrder(list).map(({ map }) => map.id), [1, 2, 3, 4]);
    const keys = blurKeys([entry("ancestor", 1, { blur: 1, upscale: 9, tone: 1 }), entry("neighbour", 2, { blur: 1, upscale: 6 }), entry("neighbour", 3), entry("focus", 4)]);
    assert.equal(keys[0], 0);
    assert.equal(keys[1], keys[2]);
    assert.equal(keys[3], 0);
  });

  it("hands the title over to a place only once its picture is in", () => {
    const view = viewOf(DUROTAR);
    view.focusId = KALIMDOR;
    const drawn = collectMaps(view, base, null, () => false);
    const { camera: { x, y } } = view;
    const pick = (settled: boolean) => {
      const picker = new FocusPicker(view, land, () => settled);
      return { id: picker.pick(drawn, [x, y], [0, 0, 1200, 800], 1, 1).id, why: picker.why };
    };
    const waiting = pick(false);
    assert.equal(waiting.why.relation, "deeper");
    if ((drawn.find(({ map }) => map.id === KALIMDOR)?.upscale ?? 0) <= 2.1) assert.equal(waiting.id, KALIMDOR);
    assert.notEqual(pick(true).id, KALIMDOR);
  });

  it("keeps a jump inside the zoom limits and the map on the stage", () => {
    const view = viewOf(KALIMDOR), limits = new CameraLimits(view, () => false);
    const { min, max } = limits.bounds(view.camera) ?? assert.fail();
    assert.ok(min < view.camera.scale && view.camera.scale < max);
    assert.equal(limits.limit({ ...view.camera, scale: max * 9 }, undefined, null).scale, max);
    const far = limits.limit({ ...view.camera, x: view.camera.x + 50 }, undefined, null);
    const off = limits.pinOff(far, "centre");
    assert.ok(off && Math.abs(off.x) < 1e-9 && Math.abs(off.y) < 1e-9);
  });

  it("throws the map only when the pointer still moved, and never drags it past the band", () => {
    assert.equal(throwSpeed([{ t: 0, x: 0, y: 0 }], 10), null);
    assert.equal(throwSpeed([{ t: 0, x: 0, y: 0 }, { t: 50, x: 50, y: 0 }], 400), null);
    assert.deepEqual(throwSpeed([{ t: 0, x: 0, y: 0 }, { t: 50, x: 50, y: 0 }], 60), { x: 1, y: 0 });
    assert.equal(throwSpeed([{ t: 0, x: 0, y: 0 }, { t: 10, x: 900, y: 0 }], 20)?.x, 4);
    assert.ok(dragBand(10) > 8 && dragBand(10) < 10);
    assert.ok(dragBand(5000) <= 64 && dragBand(-5000) >= -64);
  });

  it("loads a thing once, and remembers a failure", async () => {
    let told = 0;
    const once = new Once<number>(() => { told += 1; });
    assert.equal(once.peek("a"), undefined);
    assert.equal(once.load("a", Promise.resolve(7)), null);
    assert.ok(once.loading("a"));
    once.load("b", Promise.reject(new Error("gone")));
    await new Promise((resolve) => setTimeout(resolve));
    assert.equal(once.peek("a"), 7);
    assert.equal(once.peek("b"), null);
    assert.ok(!once.loading("b"));
    assert.equal(told, 1);
  });

  it("reads a terrain's list of tiles, there or missing", () => {
    const there = tileTest({ 3: ["1_2"] }, true), missing = tileTest({ 3: ["1_2"] }, false);
    assert.ok(there(3, 1, 2) && !there(3, 1, 1) && !there(4, 1, 2));
    assert.ok(!missing(3, 1, 2) && missing(3, 1, 1) && missing(4, 1, 2));
  });

  it("calls frames slow by the average of forty", () => {
    const pace = new FramePace();
    for (let i = 0; i < 39; i++) assert.equal(pace.slow(20), false);
    assert.equal(pace.slow(20), true);
    for (let i = 0; i < 39; i++) pace.slow(5);
    assert.equal(pace.slow(5), false);
  });

  it("lays a picture out in whole tiles at the level asked for", () => {
    const art = { width: 1002, height: 668, tileSize: 256, maxZoom: 2, url: "/{id}/{z}/{x}_{y}.webp" };
    const small = pictureTiles(art, 5, 296), full = pictureTiles(art, 5, 5000);
    assert.deepEqual(small.map(({ src }) => src), ["/5/1/0_0.webp", "/5/1/1_0.webp", "/5/1/0_1.webp", "/5/1/1_1.webp"]);
    assert.equal(full.length, 12);
    assert.equal(full[1].left, 256 / 1002);
  });
});

describe("world map viewer", () => {
  it("reads a link and writes the same address", () => {
    const link = readAddress("?x=0.5&y=0.25&z=1.50&era=classic&event=e1&cmp=5.1.0");
    assert.deepEqual(link.view, { x: 0.5, y: 0.25, z: 1.5 });
    assert.ok(link.compare && link.compareAt !== null && link.at === null && link.entrance === null);
    assert.equal(mapAddress("/ru", mapOf(COSMIC), COSMIC, { view: link.view, era: link.era, at: null, event: link.event ?? undefined, compare: link.compareAt ?? undefined }),
      "/ru/wow/map?x=0.5000&y=0.2500&z=1.50&era=classic&event=e1&cmp=5.1.0");
    // A broken view or patch asks for nothing.
    const broken = readAddress("?x=0.5&y=zz&z=1&at=new&cmp=1");
    assert.ok(broken.view === null && broken.at === null && broken.compare && broken.compareAt === null);
  });

  it("tells the places around the map in view", () => {
    const { maps } = base, durotar = mapOf(DUROTAR), kalimdor = mapOf(KALIMDOR);
    assert.equal(whereabouts(maps, DUROTAR), "Durotar, Kalimdor");
    assert.equal(overviewOf(maps, durotar)?.id, KALIMDOR);
    assert.equal(overviewOf(maps, mapOf(AZEROTH)), null);
    const [x0, y0, x1, y1] = kalimdor.frame, [a, b, c, d] = durotar.box;
    const hit = childAt(maps, KALIMDOR, ((a + c) / 2 - x0) / (x1 - x0), ((b + d) / 2 - y0) / (y1 - y0));
    assert.ok(hit !== null && kalimdor.children.includes(hit));
    const names = listedPlaces(maps, kalimdor, "en").places.map(({ map }) => map.name);
    assert.ok(names.includes("Durotar"));
    assert.deepEqual(names, [...names].sort());
    const portal = { id: "p", map: DUROTAR, kind: "portal" as const, name: "", x: 0, y: 0, target: ORGRIMMAR };
    assert.equal(leadsTo(maps, portal), "Orgrimmar");
    assert.equal(leadsTo(maps, { ...portal, kind: "dungeon" }), undefined);
  });

  it("starts the trail at the site, through the map's own page when an era has no Cosmic map", () => {
    const labels = (chain: number[]) => trailOf(chain.map(mapOf), COSMIC, "en").map(({ mapId, href }) => [mapId, href]);
    assert.deepEqual(labels([COSMIC]), [[undefined, "/"], [COSMIC, "/wow/map"]]);
    assert.deepEqual(labels([AZEROTH]).slice(0, 2), [[undefined, "/"], [undefined, "/wow/map"]]);
  });

  it("leaves out points of maps that are not shown", () => {
    const all = eraIndex(bundle, base, base, new Set(), undefined), some = eraIndex(bundle, base, base, new Set([KALIMDOR]), undefined);
    assert.ok(all.poisByMap.has(KALIMDOR) && all.byId.has(KALIMDOR));
    assert.ok(!some.poisByMap.has(KALIMDOR) && !some.byId.has(KALIMDOR));
  });
});
