import approaches from "../../components/wow/forever/dungeonApproaches.json";
import stories from "../../components/wow/forever/dungeonStories.json";
import intel from "../../components/wow/forever/dungeonIntel.json";
import test from "node:test";
import assert from "node:assert/strict";
import { allDungeons } from "../../components/wow/forever/instanceFacts.ts";
import { dungeonGuides } from "../../components/wow/forever/dungeonGuides.ts";
import { hallBosses, hallTrash } from "../../components/wow/forever/hallOfThanes.ts";
import { pullModel } from "../../components/wow/forever/map/pullModel.ts";
import entries from "../../components/wow/forever/dungeonEntry.json";
import equipment from "../../components/wow/forever/dungeonEquipment.json";
import supplement from "../../components/wow/forever/instanceSupplement.json";
import names from "../../components/wow/forever/dungeonItemRu.json";
import vignettes from "../../components/wow/forever/dungeonVignettes.json";

for (const { slug } of allDungeons) {
  test(`${slug} shares route progress and has translated encounter and equipment data`, () => {
    const guide = slug === "hall-of-thanes" ? { bosses: hallBosses, trash: hallTrash, route: [] } : dungeonGuides[slug];
    const entry = entries[slug as keyof typeof entries];
    assert.match(entry.url, /^https:\/\/azeroth\.wiki\/forever\/map\//);
    assert.ok(entry.quests.length);
    const order = (lang: "en" | "ru") => {
      assert.ok(stories[slug as keyof typeof stories][lang]);
      const area = approaches[slug as keyof typeof approaches];
      assert.ok(area.zone[lang] && area.start[lang]);
      for (const value of [area.x, area.y, entry.x, entry.y]) assert.ok(+value >= 0 && +value <= 100);
      assert.ok(entry.intro[lang] && entry.quests.every(q => q[lang]));
      const { stops } = pullModel(slug, guide, lang);
      guide.bosses.forEach((boss, i) => {
        const page = vignettes[boss.name as keyof typeof vignettes];
        assert.ok(page?.[lang], boss.name);
      });
      return stops.map(({ encounter, floor, x, y }) => [encounter, floor, x, y]);
    };
    assert.deepEqual(order("en"), order("ru"));
    const gear = equipment[slug as keyof typeof equipment];
    const loot = supplement[slug as keyof typeof supplement].loot;
    assert.deepEqual(gear.map(x => [x.id, x.boss]), loot.map(x => [x.id, x.boss]));
    for (const item of loot) assert.match(names[String(item.id) as keyof typeof names] ?? item.name.ru, /[а-яё]/i);
  });
}

test("creature spell variants are unique per record and localized in both languages", () => {
  for (const people of Object.values(intel)) {
    for (const person of people) {
      const ids = new Set<number>();
      for (const spell of person.skills) {
        assert.ok(!ids.has(spell.id), person.unit);
        ids.add(spell.id);
        assert.ok(spell.name.en && spell.name.ru);
        if (spell.description) assert.ok(spell.description.en && spell.description.ru);
      }
    }
  }
});
