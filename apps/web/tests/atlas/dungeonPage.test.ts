import assert from "node:assert/strict";
import { test } from "node:test";
import { getDungeonCombatIntel } from "../../components/wow/mythic/dungeonCombatIntel.server.ts";
import { dungeonPageModel } from "../../components/wow/mythic/dungeonPageModel.server.ts";
import { dungeonSlugs } from "../../lib/data/wow/mythic/dungeonRoutes.ts";

for (const locale of ["en", "ru"] as const) test(`every dungeon page has the same blocks with data (${locale})`, () => {
  for (const slug of dungeonSlugs) {
    const model = dungeonPageModel(getDungeonCombatIntel({ slug }), locale), at = `${locale} ${slug}`;
    assert.ok(model.pulls.length && model.bosses.length && model.enemies.length && model.loot.length && model.forces, at);
    // Links inside the page: a boss leads to its pull and its enemies, an item to its boss, a pull to known enemies.
    for (const boss of model.bosses) assert.ok(boss.pull && model.pulls[boss.pull - 1].boss && boss.units.length, `${at} boss ${boss.name}`);
    for (const item of model.loot) assert.ok(model.bosses.some((boss) => boss.id === item.boss), `${at} item ${item.name}`);
    const listed = new Set(model.enemies.flatMap((entry) => [entry.unit, ...entry.also]));
    for (const { unit } of model.pulls.flatMap((pull) => pull.enemies)) assert.ok(model.units[unit].boss || listed.has(unit), `${at} enemy ${unit}`);
    // Spawned copies are folded into one row.
    const rows = model.enemies.map((entry) => [model.units[entry.unit].name, ...model.units[entry.unit].casts.map((cast) => cast.name + cast.action)].join("|"));
    assert.equal(new Set(rows).size, rows.length, `${at} repeats an enemy`);
    if (model.ordered) assert.ok(model.pulls.at(-1)!.total >= 100, `${at} route reaches 100% of the forces`);
  }
});

import { lootAnchor, lootBoss } from "../../components/wow/mythic/lootAnchor.ts";

test("loot fragments always identify an actual boss of the selected dungeon", () => {
  const bosses = [{ id: 2791 }, { id: 2792 }];
  for (const id of [2791, 2792, 2791]) assert.equal(lootBoss(lootAnchor(id), bosses), id);
  assert.equal(lootAnchor(0), "#loot");
  for (const hash of ["#loot", "#loot-42", "#loot-2791extra", "#boss-2791"]) assert.equal(lootBoss(hash, bosses), undefined);
});
