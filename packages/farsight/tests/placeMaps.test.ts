import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AtlasMap } from "../src/maps";
import { placeMaps, type MapSource } from "../src/placeMaps";
import { composeSet, mapSet, transferCamera } from "../src/sets";
import { CHART, COAST, FAR, HILLS, ISLE, PORT, sources, WORLD, world } from "./world";

const at = (maps: Map<number, AtlasMap>, id: number) => maps.get(id) ?? assert.fail(`no map ${id}`);

describe("placing maps", () => {
  it("hangs each map at its rectangle in the parent's picture", () => {
    const maps = world(), chart = at(maps, CHART), top = at(maps, WORLD), isle = at(maps, ISLE);
    assert.deepEqual(chart.frame, [0, 0, 1, 1333 / 2000]);
    assert.ok(top.portal && !isle.portal, "a world on a chart opens through a portal");
    assert.deepEqual([chart.depth, top.depth, isle.depth, at(maps, COAST).depth], [0, 1, 2, 3]);
    assert.deepEqual(isle.children, [COAST, PORT, HILLS]);
    const { frame: f } = isle, { box } = at(maps, COAST);
    assert.ok(Math.abs((box[0] - f[0]) / (f[2] - f[0]) - 0.5) < 1e-9 && Math.abs((box[3] - f[1]) / (f[3] - f[1]) - 0.55) < 1e-9);
  });

  it("fits a picture of another shape into its box, centred", () => {
    const [chart, , isle] = sources;
    const tall = placeMaps([{ ...isle, parentId: null }, { ...chart, id: 9, type: "zone", parentId: ISLE, rectInParent: [0, 0, 0.5, 1] }]);
    const { box, frame } = at(tall, 9);
    assert.ok(Math.abs((frame[2] - frame[0]) / (frame[3] - frame[1]) - 2000 / 1333) < 1e-9);
    assert.ok(Math.abs(box[1] + box[3] - frame[1] - frame[3]) < 1e-9);
  });

  it("stands maps that hang nowhere side by side, and leaves out what cannot be drawn", () => {
    const lost: MapSource = { ...sources[3], id: 20, parentId: 999 }, bare: MapSource = { ...sources[3], id: 21, art: null }, cellar: MapSource = { ...sources[3], id: 22, type: "dungeon" };
    const maps = placeMaps([...sources, lost, bare, cellar]);
    assert.equal(at(maps, 20).depth, 0);
    assert.ok(at(maps, 20).frame[0] > at(maps, CHART).frame[2]);
    assert.ok(!maps.has(21) && !maps.has(22));
  });

  it("places another moment on today's world: only what a parent lists, only under the root", () => {
    const today = world();
    const then = sources.filter(({ id }) => id !== CHART).map((map) => map.id === ISLE ? { ...map, children: [COAST] } : map);
    const maps = placeMaps(then, { root: WORLD, anchors: today, explicit: new Set([ISLE]) });
    assert.deepEqual(at(maps, WORLD).frame, at(today, WORLD).frame);
    assert.deepEqual(at(maps, ISLE).children, [COAST]);
    assert.ok(!maps.has(PORT) && maps.has(FAR));
  });
});

describe("another moment", () => {
  const today = mapSet("today", world().values());
  it("shows its own pictures over the maps that were there, never a place hanging nowhere", () => {
    const isle = { ...at(today.maps, ISLE), name: "Isle before the flood" };
    const then = composeSet("then", today, [{ only: [WORLD, COAST, FAR], own: [{ ...isle, depth: 0, parent: null }] }]);
    assert.equal(then.maps.get(ISLE)?.name, "Isle before the flood");
    assert.deepEqual(then.maps.get(ISLE)?.children, [COAST]);
    assert.ok(!then.maps.has(FAR) && !then.maps.has(PORT));
  });

  it("keeps the camera over the same place", () => {
    const isle = at(today.maps, ISLE), moved = { ...isle, frame: isle.frame.map((v) => v * 2) as AtlasMap["frame"] };
    const then = mapSet("then", [moved]);
    const camera = { x: isle.frame[0], y: isle.frame[1], scale: 1000 };
    assert.deepEqual(transferCamera(camera, today, then, [ISLE]), { x: moved.frame[0], y: moved.frame[1], scale: 500 });
    assert.equal(transferCamera(camera, today, then, [FAR]), null);
  });
});
