import test from "node:test";
import assert from "node:assert/strict";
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
  assert.equal(entranceTarget("kroldok-stronghold")?.approximate, true);
  assert.equal(entranceTarget("hyjal-summit")?.era, "cataclysm");
  assert.equal(entranceTarget("onyxias-lair")?.map, 70);
  assert.equal(entranceTarget("constructor"), null);
  assert.equal(entranceTarget(null), null);
});
