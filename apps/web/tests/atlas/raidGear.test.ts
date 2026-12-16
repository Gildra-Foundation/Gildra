import { test } from "node:test";
import assert from "node:assert/strict";
import { foreverClasses } from "../../data/wow/forever/classes/roster.ts";
import { matchesGear, raidSpecs, allGear } from "../../components/wow/forever/raids/gearFilter.ts";
import drops from "../../components/wow/forever/raids/drops.json" with { type: "json" };
import gear from "../../components/wow/forever/raids/gear.json" with { type: "json" };

test("every raid item has a class and every specialization narrows eligible gear", () => {
  const items = new Set(Object.values(drops).flat(2).flatMap(b => b.items.map(i => i.id)));
  assert.deepEqual(new Set(Object.keys(gear).map(Number)), items);
  for (const id of items) {
    assert.ok(matchesGear(id, allGear));
    assert.ok(foreverClasses.some(c => matchesGear(id, { player: c.slug, spec: "" })));
  }
  for (const {slug: player} of foreverClasses) {
    const allowed = [...items].filter(id => matchesGear(id, { player, spec: "" }));
    for (const {slug: spec} of raidSpecs(player)) {
      const result = [...items].filter(id => matchesGear(id, { player, spec }));
      assert.ok(result.length && result.length < allowed.length && result.every(id => allowed.includes(id)), player + " " + spec);
    }
  }
});

import equipment from "../../components/wow/forever/dungeonEquipment.json" with { type: "json" };
import dungeonGear from "../../components/wow/forever/dungeonGear.json" with { type: "json" };

test("dungeon eligibility covers both simulator databases, bags and ammo across nine classes", () => {
  const ids = new Set(Object.values(equipment).flat().map(i => i.id));
  assert.deepEqual(new Set(Object.keys(dungeonGear).map(Number)), ids);
  assert.equal(foreverClasses.flatMap(c => raidSpecs(c.slug)).length, 27);
  for (const id of ids) {
    assert.ok(foreverClasses.some(c => matchesGear(id, { player: c.slug, spec: "" })), String(id));
  }
  for (const {slug: player} of foreverClasses) {
    assert.equal(matchesGear(9399, {player, spec: ""}), ["hunter", "rogue", "warrior"].includes(player));
    const eligible = [...ids].filter(id => matchesGear(id, { player, spec: "" }));
    for (const {slug: spec} of raidSpecs(player)) {
      const result = [...ids].filter(id => matchesGear(id, { player, spec }));
      assert.ok(result.includes(4500) && result.length < eligible.length && result.every(id => eligible.includes(id)));
    }
  }
});
