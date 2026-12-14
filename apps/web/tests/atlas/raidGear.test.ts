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
