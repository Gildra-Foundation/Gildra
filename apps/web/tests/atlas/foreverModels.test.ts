import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { modelAppearance, modelThumbnail } from "../../components/wow/forever/modelAppearance.ts";
import { raidModels } from "../../components/wow/forever/raids/raidModels.ts";
import { packs } from "../../components/wow/forever/raids/packs.ts";
import { animationLabel, availableAnimations, shortcuts } from "../../components/wow/shared/dungeons/dungeonAnimations.ts";
import { dungeonGuides } from "../../components/wow/forever/dungeonGuides.ts";
import { hallBosses, hallTrash } from "../../components/wow/forever/hallOfThanes.ts";
import { dungeonPulls } from "../../components/wow/forever/map/pullNotes.ts";
import { pullModel } from "../../components/wow/forever/map/pullModel.ts";
import routes from "../../components/wow/forever/map/routes.json";
import models from "../../components/wow/forever/dungeonModels.json";

test("The model selector only offers names the actor exposes", () => {
  const values = ["Stand", "Attack1H", "Attack1H", "Run", "Death", "DressingRoom"];
  const names = availableAnimations({ getNumAnimations: () => values.length, getAnimation: i => values[i] });
  assert.deepEqual(names, ["Stand", "Attack1H", "Run", "Death"]);
  assert.deepEqual(shortcuts(names), ["Stand", "Attack1H", "Death"]);
  assert.equal(animationLabel("Attack1H", "ru"), "Атака · Одноручное");
  assert.deepEqual(availableAnimations(), []);
});

for (const slug of Object.keys(routes)) {
  test(`Display references cover every ${slug} unit independently of locale`, () => {
    const guide = slug === "hall-of-thanes" ? { bosses: hallBosses, trash: hallTrash } : dungeonGuides[slug];
    const roster = (["ru", "en"] as const).map(lang => pullModel(slug, guide, lang).stops.flatMap(s => s.units.map(u => u.name)));
    assert.deepEqual(roster[0], roster[1]);
    const units = [...roster[0], ...guide.bosses.map(b => b.name), ...(guide.trash ?? []).map(t => t.name),
      ...(dungeonPulls[slug] ?? []).flatMap(p => p.enemies)];
    for (const raw of new Set(units)) {
      if (raw === "Warpwood Pod") continue; // Environmental object, not a creature.
      const row = models[raw.replace(/^\d+ × /, "") as keyof typeof models];
      assert.ok(row?.displays.length && row.displays.every(id => Number.isInteger(id) && id > 0), raw);
    }
  });
}

test("Forever substitutes use the reviewed display in its own model catalogue", () => {
  // Classic 2882 is a male dwarf in the same robes. 2885 is the female orc.
  assert.deepEqual(models["Twilight Outrider"], { displays: [2885], reference: true });
  assert.deepEqual(models["Twilight Commander Zarmok"], { displays: [2900], reference: true });
  for (const [unit, display] of [
    ["Nar’gurk", 19751], // two-headed ogre
    ["Snowtalon", 72526], // frost raptor
    ["Cinder", 72509], // fire raptor
    ["Bolt", 72528], // lightning raptor
    ["Bonesnout the Unbroken", 52694], // giant boar
  ] as const) {
    assert.deepEqual(models[unit], { displays: [display], reference: true, live: true }, unit);
  }
});

test("Mixed encounters use each form’s own model catalogue and thumbnail", () => {
  const { variants } = modelAppearance(raidModels["The Wild King"]);
  assert.equal(variants[0].portrait, undefined);
  assert.equal(variants[2].live, true);
  assert.match(variants[2].portrait!, /retail-53687\.webp$/);
  assert.equal(variants[3].live, false);
  assert.match(variants[3].portrait!, /classic-2179\.webp$/);
  const groups = [
    ...Object.values(models).map(row => row.displays.slice(1)),
    ...Object.values(raidModels).map(ids => ids.slice(1)),
    ...Object.values(packs).flat().map(pack => pack.displays),
  ];
  for (const id of groups.flat()) {
    const file = modelThumbnail(id);
    assert.ok(existsSync("public" + file), file);
  }
  assert.deepEqual(models.Sneed.displays, [1269, 7125]);
  assert.deepEqual(models["Lyn the Ignored"].displays, [3559]);
  assert.deepEqual(models["Var’Taka"], { displays: [91294], reference: true, live: true });
  assert.deepEqual(raidModels["Time-Lost Battalion"], [4248, 1918, 1267]);
});
