import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clipBox, overlap, placeBox, type Box } from "../src/camera";
import { CameraLimits } from "../src/cameraLimits";
import { collectMaps, outsideOf } from "../src/collect";
import { blurKeys, drawOrder, layOut } from "../src/compose";
import { FocusPicker } from "../src/focus";
import { FramePace } from "../src/framePace";
import { dragBand, throwSpeed } from "../src/gestures";
import type { AtlasMap } from "../src/maps";
import { MovingView } from "../src/movingView";
import { MapView } from "../src/mapView";
import { Once } from "../src/once";
import { isWithin, liesIn, mapSet, subtreeOf } from "../src/sets";
import { tileTest } from "../src/terrainIndex";
import { pictureTiles } from "../src/tiles";
import type { DrawnMap } from "../src/types";
import { COAST, ISLE, world } from "./world";

const base = mapSet("today", world().values());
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

describe("view", () => {
  it("can check a flight before committing history without consuming it", () => {
    class TestView extends MovingView {
      hasGround() { return true; }
      invalidate() {}
      settles = 0;
      scheduleSettle() { this.settles++; }
      markMoving() {}
      setHover() {}
      blink(change: () => void) { change(); }
      frame() { this.step(performance.now(), 16, false); }
    }
    for (const reducedMotion of [true, false]) {
      const view = new TestView(base, { ...viewOf(COAST).options, reducedMotion });
      view.width = 1200;
      view.height = 800;
      view.camera = view.fitWhole(mapOf(COAST));
      view.flyToPoint(ISLE, 0.5, 0.5);
      assert.equal(view.pendingFlight, true);
      assert.equal(view.takeFlown(), true);
      assert.equal(view.pendingFlight, false);
      view.jumpToMap(ISLE);
      const saved = { ...view.camera, x: view.camera.x + 1 / view.camera.scale };
      view.jumpTo(saved, { restore: true });
      assert.deepEqual(view.camera, saved);
      // The outgoing sheet still takes up space for several frames after Forward.
      view.options.insets = { ...view.insets, bottom: 380, left: 300 };
      for (let frame = 0; frame < 5; frame++) view.frame();
      assert.deepEqual(view.camera, saved);
      view.options.insets = { ...view.insets, bottom: 0, left: 0 };
      view.frame();
      assert.deepEqual(view.camera, saved);
      view.jumpToMap(ISLE);
      assert.notDeepEqual(view.camera, saved);
      // A late panel change after an instant flight must update browser history too.
      view.options.insets = { ...view.insets, bottom: 380, left: 300 };
      view.settles = 0;
      for (let frame = 0; frame < (reducedMotion ? 1 : 50); frame++) view.frame();
      assert.ok(view.settles > 0, "write the final camera after spring-back");
    }
  });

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
    assert.ok(isWithin(base, COAST, ISLE) && !isWithin(base, ISLE, COAST));
    assert.ok(liesIn(mapOf(COAST), mapOf(ISLE)) && !liesIn(mapOf(ISLE), mapOf(COAST)));
    assert.ok(subtreeOf(base, ISLE).has(COAST) && !subtreeOf(base, COAST).has(ISLE));
    assert.equal(subtreeOf(base, -5).size, 0);
  });

  it("draws the map in view whole, the way up to it as backdrops under it", () => {
    const list = collectMaps(viewOf(COAST), base, COAST, () => false);
    assert.equal(list.focus?.id, COAST);
    const { held, draws, exclude } = layOut(list, 1);
    assert.equal(held?.map.id, COAST);
    assert.equal(held?.alpha, 1);
    assert.ok(exclude);
    const at = draws.findIndex((entry) => entry.role === "focus");
    draws.forEach((entry, i) => assert.equal(i < at, entry.role === "ancestor" || entry.role === "neighbour", String(entry.map.id)));
    assert.equal(draws.find((entry) => entry.map.id === ISLE)?.role, "ancestor");
  });

  it("orders backdrops, neighbours, the map in view and its places, and gives neighbours one blur", () => {
    const entry = (role: DrawnMap["role"], id: number, more: Partial<DrawnMap> = {}) => ({ map: { ...mapOf(COAST), id }, role, alpha: 1, screen: [0, 0, 1, 1], clip: [0, 0, 1, 1], upscale: 1, blur: 0, ...more }) as DrawnMap;
    const list = [entry("child", 4), entry("focus", 3), entry("neighbour", 2), entry("ancestor", 1)];
    assert.deepEqual(drawOrder(list).map(({ map }) => map.id), [1, 2, 3, 4]);
    const keys = blurKeys([entry("ancestor", 1, { blur: 1, upscale: 9, tone: 1 }), entry("neighbour", 2, { blur: 1, upscale: 6 }), entry("neighbour", 3), entry("focus", 4)]);
    assert.equal(keys[0], 0);
    assert.equal(keys[1], keys[2]);
    assert.equal(keys[3], 0);
  });

  it("hands the title over to a place only once its picture is in", () => {
    const view = viewOf(COAST);
    view.focusId = ISLE;
    const drawn = collectMaps(view, base, null, () => false);
    const { camera: { x, y } } = view;
    const pick = (settled: boolean) => {
      const picker = new FocusPicker(view, land, () => settled);
      return { id: picker.pick(drawn, [x, y], [0, 0, 1200, 800], 1, 1).id, why: picker.why };
    };
    const waiting = pick(false);
    assert.equal(waiting.why.relation, "deeper");
    if ((drawn.find(({ map }) => map.id === ISLE)?.upscale ?? 0) <= 2.1) assert.equal(waiting.id, ISLE);
    assert.notEqual(pick(true).id, ISLE);
  });

  it("keeps a jump inside the zoom limits and the map on the stage", () => {
    const view = viewOf(ISLE), limits = new CameraLimits(view, () => false);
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
