import test from "node:test";
import assert from "node:assert/strict";
import { foreverEntranceSet } from "../../components/wow/worldMap/foreverEntranceSet";
import { mapSet } from "../../components/wow/worldMap/engine/sets";
import positions from "../../components/wow/forever/dungeonWorld.json";
import { entranceTarget } from "../../components/wow/forever/entranceTarget";
import { foreverRaids, newDungeons, returningDungeonDetails } from "../../components/wow/forever/instanceData";

test("Every Forever guide has a valid world-map entrance", () => {
  const keys = [...newDungeons, ...returningDungeonDetails].map(row => row.slug).concat(foreverRaids.map(row => row.id));
  assert.equal(new Set(keys).size, 31);
  for (const slug of keys) {
    const target = entranceTarget(slug);
    assert.ok(target && Number.isInteger(target.map) && target.map > 0, slug);
    assert.ok([target.x, target.y].every(n => n > 0 && n < 1), slug);
  }
  assert.equal(entranceTarget("city-of-dalaran")?.map, 9000000);
  assert.equal(entranceTarget("kroldok-stronghold")?.map, 2548);
  assert.equal(entranceTarget("hyjal-summit")?.era, "cataclysm");
  assert.equal(entranceTarget("onyxias-lair")?.map, 70);
  assert.equal(entranceTarget("constructor"), null);
  assert.equal(entranceTarget(null), null);
});

test("Riverglades uses the local gate on its own tiles and agrees with the continent overview", () => {
  const east = mapSet("vanilla", [{
    id: 13, type: "continent", name: "Eastern Kingdoms", slug: "eastern-kingdoms",
    parent: null, children: [], art: null, page: true, depth: 1, portal: false,
    box: [0, 0, 100, 100], frame: [0, 0, 100, 100],
  }]);
  const gate = entranceTarget("kroldok-stronghold")!;
  const scoped = foreverEntranceSet(east, gate.map, "Ривергледс");
  assert.equal(scoped.maps.get(gate.map)?.name, "Ривергледс");
  assert.deepEqual(scoped.maps.get(13)?.children, [2548]);
  assert.deepEqual(east.maps.get(13)?.children, []);
  assert.equal(east.maps.has(gate.map), false);
  const [l, t, r, b] = scoped.maps.get(gate.map)!.frame;
  const [id, x, y] = positions["kroldok-stronghold"];
  assert.equal(id, 13);
  assert.ok(Math.abs(l + (r-l)*gate.x - x) < 0.01);
  assert.ok(Math.abs(t + (b-t)*gate.y - y) < 0.01);
});
