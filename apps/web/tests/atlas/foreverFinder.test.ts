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
      assert.ok(guide.trash?.length, slug);
      guide.bosses.forEach((_, i) => assert.ok(hits.some(hit => hit[2] === "encounter-" + (i + 1)), slug));
      for (const [id, name] of items) {
        assert.ok(name);
        ids.add(id);
      }
    }
    assert.equal(ids.size, 1241);
  }
});
