import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { foreverRaids, raidEncounters } from "../../components/wow/forever/instanceData.ts";
import drops from "../../components/wow/forever/raids/drops.json" with { type: "json" };
import translations from "../../components/wow/forever/raids/itemRu.json" with { type: "json" };
import { tactics } from "../../components/wow/forever/raids/tactics.ts";
import media from "../../data/wow/forever/picker-media.json" with { type: "json" };

for (const raid of foreverRaids) {
  test(raid.id + " has both routes, a complete roster and local art for verified encounters and loot", () => {
    for (const root of ["(site)", "ru"]) {
      assert.ok(existsSync(new URL("../../app/" + root + "/wow/forever/raids/" + raid.id + "/page.tsx", import.meta.url)));
    }
    assert.deepEqual(drops[raid.id].map(row => row.boss), raidEncounters[raid.id]);
    assert.equal(drops[raid.id].length, raid.bosses);
    for (const { boss, items } of drops[raid.id]) {
      const guide = tactics[boss];
      assert.ok(guide.ru);
      if (guide.notes) {
        const slug = boss.toLowerCase().replaceAll("’", "").replaceAll(" ", "-");
        assert.ok(existsSync(new URL("../../public/images/wow/forever/raids/" + slug + ".webp", import.meta.url)), boss);
        for (const [en, ru] of guide.notes) assert.ok(en && ru);
      }
      assert.equal(items.length, new Set(items.map(item => item.id)).size);
      for (const { id } of items) {
        assert.ok(translations[String(id) as keyof typeof translations]);
        const [name, icon] = media.extra[String(id) as keyof typeof media.extra];
        assert.ok(name && typeof icon === "string" && existsSync(new URL("../../public" + icon, import.meta.url)));
      }
    }
  });
}

import { raidModels } from "../../components/wow/forever/raids/raidModels.ts";
import { approaches } from "../../components/wow/forever/raids/approaches.ts";
import { floors, stops } from "../../components/wow/forever/raids/interiors.ts";

for (const { id } of foreverRaids) {
  test(id + " has accessible maps, a model and bilingual steps for each encounter", () => {
    const route = stops[id];
    const pins = new Set(route.map(([i]) => i));
    assert.equal(pins.size, route.length);
    for (const [i, floor, x, y] of route) {
      assert.ok(raidEncounters[id][i] && floors[id][floor]);
      assert.ok(x > 0 && x < 100 && y > 0 && y < 100);
    }
    for (const [floor, { art, overlay }] of floors[id].entries()) {
      assert.ok(route.some(([, f]) => f === floor));
      for (const file of [art, ...(overlay ? [overlay + ".svg"] : [])]) {
        assert.ok(existsSync(new URL("../../public/images/wow/forever/raids/interior/" + file, import.meta.url)), file);
      }
    }
    for (const [i, name] of raidEncounters[id].entries()) {
      assert.ok(raidModels[name]?.length);
      for (const lang of ["en", "ru"] as const) {
        const [where, pull] = approaches[name][lang];
        assert.ok(where && pull);
      }
      assert.equal(Boolean(tactics[name].notes), pins.has(i));
      if (pins.has(i)) assert.equal(tactics[name].notes?.length, id === "onyxias-lair" ? 3 : 5);
    }
  });
}

import previews from "../../components/wow/forever/raids/spellPreview.json" with { type: "json" };
import { rolePreview } from "../../components/wow/forever/raids/previewCopy.ts";

test("Prison previews have local icons and role notes without implying a verified fight", () => {
  const unknown = raidEncounters["barrow-deeps"].filter(boss => !tactics[boss].notes);
  assert.deepEqual(new Set(Object.keys(previews)), new Set(unknown));
  assert.deepEqual(new Set(Object.keys(rolePreview)), new Set(unknown));
  const ids = new Set<number>();
  for (const [boss, preview] of Object.entries(previews)) {
    const roles = rolePreview[boss as keyof typeof rolePreview];
    for (const lang of ["en", "ru"] as const) {
      assert.ok(roles.tank[lang] && roles.healer[lang] && roles.dps[lang]);
    }
    for (const skill of preview.skills) {
      assert.ok(skill.name.en && skill.name.ru && skill.effect.ru && skill.effect.en);
      assert.ok(existsSync(new URL("../../public" + skill.icon, import.meta.url)), skill.icon);
      assert.ok(!ids.has(skill.id));
      ids.add(skill.id);
    }
  }
  assert.equal(ids.size, 16);
  assert.ok(ids.has(1293030) && ids.has(1293031));
});

test("raid encounter ids are distinct from NPC identifiers, including multi-actor encounters", () => {
  const rows = Object.values(drops).flat();
  assert.equal(new Set(rows.map(r => r.encounterId)).size, 22);
  assert.ok(rows.every(r => r.encounterId > 0 && r.encounterId !== r.npcId));
  assert.deepEqual(drops["hyjal-summit"].map(row => row.encounterId),
    [3337, 3344, 3339, 3340, 3338, 3345, 3346, 3341, 3342, 3343, 3347, 3348, 3349]);
  assert.equal(drops["hyjal-summit"][2].npcId, null);
});

import { matchesRaidSearch } from "../../components/wow/forever/raids/raidSearch.ts";

test("boss search accepts log aliases, encounter IDs and NPCs without partial numeric matches", () => {
  const rows = Object.values(drops).flat().map(r => ({
    name: { en: r.boss, ru: tactics[r.boss].ru }, encounter: r.encounterId, npc: r.npcId ?? undefined, note: "",
  }));
  function find(query: string) {
    return rows.filter(r => matchesRaidSearch(query, r)).map(r => r.encounter);
  }
  for (const r of rows) {
    assert.deepEqual(find("#" + r.encounter), [r.encounter]);
    if (r.npc) assert.deepEqual(find(String(r.npc)), [r.encounter]);
    assert.ok(find(r.name.ru).includes(r.encounter));
    assert.ok(find(r.name.en).includes(r.encounter));
  }
  for (const empty of ["'", " ’ ", "‘'"]) assert.deepEqual(find(empty), []);
  assert.equal(find("").length, rows.length);
  assert.deepEqual(find("Sonya Darkhollow"), [3490]);
  assert.deepEqual(find("Umbrinoth"), [3490]);
  assert.deepEqual(find("Умбринот"), [3490]);
  assert.deepEqual(find("Deepscar Matriarch"), [3491]);
  assert.deepEqual(find("summit guardian"), [3337]);
  assert.deepEqual(find("Elder Minderei"), [3342]);
  assert.deepEqual(find("Nythus the Dreadbound"), [3348]);
  assert.deepEqual(find("Sylvesteris Dusksong"), [3340]);
  assert.deepEqual(find("#349"), []);
});

import { disputedDrop, matchesDropBoss } from "../../components/wow/forever/lootSource.ts";

test("Hyjal keeps one disputed item with both encounter filters and its original link", () => {
  const ambiguous = Object.entries(drops).flatMap(([slug, list]) => list.flatMap(({ boss, items }) =>
    items.flatMap(({ id }) => {
      const disputed = disputedDrop(slug, boss, id);
      return disputed ? [{ id, boss, disputed }] : [];
    })));
  assert.equal(ambiguous.length, 1);
  const row = ambiguous[0];
  assert.equal(row.id, 278441);
  assert.equal(row.boss, "Gharalis the Abyssal");
  assert.ok(matchesDropBoss(row, row.boss));
  assert.ok(matchesDropBoss(row, "Nythus the Dreambound"));
  assert.ok(!matchesDropBoss(row, "The Wild King"));
  assert.ok(!matchesDropBoss({ boss: row.boss }, "Nythus the Dreambound"));
  assert.match(row.disputed.en, /Unconfirmed.*Gharalis.*Nythus/);
  assert.match(row.disputed.ru, /не подтверждён.*Гаралиса.*Нитуса/);
});

test("raid cards use the post-hotfix combat values and weapon units", () => {
  assert.equal(new Set(media.raidIds).size, 259);
  const mantle = media.extra["278263"];
  assert.equal(mantle[3], 68);
  assert.deepEqual(mantle[6], {"2":11,"3":26,"4":31,"5":10,"18":14,"27":78});
  assert.deepEqual(media.extra["278669"][7], {speed:3300, damage:"177–266"});
});
