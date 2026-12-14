import { test } from "node:test";
import assert from "node:assert/strict";
import { dungeonIndex } from "../../components/wow/forever/dungeonIndex.ts";
import { dungeonGuides } from "../../components/wow/forever/dungeonGuides.ts";
import { hallBosses, hallTrash } from "../../components/wow/forever/hallOfThanes.ts";
import { pullModel } from "../../components/wow/forever/map/pullModel.ts";
import { allDungeons } from "../../components/wow/forever/instanceFacts.ts";

test("the bilingual dungeon finder reaches every encounter, enemy chapter and loot source", () => {
  for (const lang of ["ru","en"] as const) {
    const ids = new Set<number>();
    for (const {slug} of allDungeons) {
      const guide = slug === "hall-of-thanes" ? { bosses: hallBosses, trash: hallTrash } : dungeonGuides[slug];
      const {stops} = pullModel(slug, guide, lang);
      const {hits, items} = dungeonIndex(slug, lang, guide, stops);
      if (slug === "blackrock-depths") {
        const chest = items.filter(item => item[3] === "The Seven");
        assert.deepEqual(chest.map(item => item[0]), [11920, 11921, 11922, 11923, 11925, 11926, 11927, 11929]);
        assert.equal(items.filter(item => item[0] === 11923).length, 2);
      }
      assert.ok(guide.trash?.length, slug);
      guide.bosses.forEach((_, i) => assert.ok(hits.some(hit => hit[2] === "encounter-" + (i + 1)), slug));
      for (const [id, name] of items) {
        assert.ok(name);
        ids.add(id);
      }
    }
    assert.equal(ids.size, 1245);
  }
});

import questFacts from "../../components/wow/forever/questFacts.json" with { type: "json" };
import stops from "../../components/wow/forever/map/questStops.json" with { type: "json" };
import entries from "../../components/wow/forever/dungeonEntry.json" with { type: "json" };

test("quest facts cover preparation and pull links without inventing rewards", () => {
  const links = [...Object.values(stops).flat(), ...Object.values(entries).flatMap(e => e.quests)];
  assert.deepEqual(new Set(links.map(q => q.url.split("/").pop())), new Set(Object.keys(questFacts)));
  for (const q of Object.values(questFacts)) {
    assert.ok(q.min > 0 && q.min <= 60);
    for (const item of q.items) assert.ok(item.en && item.ru && item.id > 0 && item.qty > 0);
  }
  assert.ok(questFacts["power-stones"].items.every(item => item.choice));
  assert.equal(questFacts["a-token-of-vengeance"].items[0].choice, false);
});

import { dungeonLayouts } from "../../components/wow/forever/formationCopy.ts";

test("each dungeon boss has a suggested party setup", () => {
  for (const {slug} of allDungeons) {
    const bosses = slug === "hall-of-thanes" ? hallBosses : dungeonGuides[slug].bosses;
    assert.ok(bosses.every(boss => dungeonLayouts[boss.name]), slug);
  }
});

test("individual NPC names lead to their parent encounters", () => {
  for (const [slug, group, en, ru] of [
    ["uldaman", "The Lost Dwarves", "Olaf", "Олаф"],
    ["blackrock-depths", "The Seven", "Vile'rel", "Гнус'рел"],
    ["blackrock-depths", "The Vault", "Watchman Doomgrip", "Сторож Хватка Смерти"],
  ]) {
    const guide = dungeonGuides[slug];
    const anchor = "encounter-" + (guide.bosses.findIndex(b => b.name === group) + 1);
    for (const lang of ["en", "ru"] as const) {
      const { stops } = pullModel(slug, guide, lang);
      const { hits } = dungeonIndex(slug, lang, guide, stops);
      assert.equal(hits.filter(([name, , target]) => target === anchor && name === (lang === "en" ? en : ru)).length, 1);
      assert.ok(hits.some(([label, alias, target]) => label === (lang === "en" ? en : ru)
        && alias === (lang === "en" ? ru : en) && target === anchor));
    }
  }
});
