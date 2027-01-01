import { test } from "node:test";
import assert from "node:assert/strict";
import { lootQueryId, matchesLoot } from "../../components/wow/forever/foreverFilters.ts";
import { lootSlotOptions } from "../../components/wow/forever/instanceDetailCopy.ts";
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

test("every Forever quest identifies its start and destination in both locales", () => {
  const quests = Object.values(questFacts);
  assert.ok(quests.every(q => Number.isInteger(q.baseXp) && q.baseXp >= 0));
  assert.deepEqual(quests.filter(q => q.baseXp === 0).map(q => q.id), [7508, 5122]);
  assert.ok(quests.every(q => !("xpEstimate" in q)));
  assert.equal(new Set(quests.map(q => q.id)).size, 102);
  assert.equal(questFacts["elemental-aid"].baseXp, 6950);
  assert.equal(questFacts["a-wee-bit-o-necromancy"].baseXp, 16900);
  assert.equal(questFacts["the-spectral-chalice"].baseXp, 5650);
  assert.equal(quests.filter(q => "turnIn" in q).length, 30);
  for (const q of quests) {
    assert.ok(q.givers.length > 0);
    assert.notEqual("returnToGiver" in q && q.returnToGiver, "turnIn" in q);
    const places = [...q.givers, ...("turnIn" in q ? [q.turnIn] : [])];
    for (const place of places) {
      assert.ok(place.ru && place.en);
      if (place.coords) {
        assert.equal(place.coords.length, 2);
        assert.ok(place.coords.every(n => n >= 0 && n <= 100));
      }
    }
  }
  assert.equal(questFacts["abominable-creatures"].min, 15);
  assert.match(questFacts["abominable-creatures"].givers[0].en, /Captain Truman/);
  assert.equal(questFacts["arcane-refreshment"].givers.length, 1);
  assert.match(questFacts["vorrel-s-revenge"].turnIn.ru, /Моника/);
});

test("preparation covers the quest catalogue and every quest pin exists on the route", () => {
  const available = new Set<string>();
  const names = new Set<string>();
  for (const {slug} of allDungeons) {
    const guide = slug === "hall-of-thanes" ? { bosses: hallBosses, trash: hallTrash } : dungeonGuides[slug];
    for (const stop of pullModel(slug, guide, "en").stops) {
      names.add(stop.units[0].name.replaceAll("'", "’"));
    }
    const quests = entries[slug as keyof typeof entries].quests;
    assert.equal(new Set(quests.map(q => q.url)).size, quests.length);
    for (const q of quests) available.add(q.url.split("/").pop() ?? "");
  }
  assert.deepEqual(available, new Set(Object.keys(questFacts)));
  for (const name of Object.keys(stops)) assert.ok(names.has(name), name);
});

test("class quests retain their eligibility separately from faction", () => {
  const restricted = Object.values(questFacts).filter(q => "classIds" in q);
  assert.equal(restricted.length, 11);
  assert.deepEqual(questFacts["the-forging-of-quel-serrar"].classIds, [1, 2]);
  assert.deepEqual(questFacts["a-wee-bit-o-necromancy"].classIds, [2]);
  assert.deepEqual(questFacts["elemental-aid"].classIds, [7]);
  assert.deepEqual(questFacts["arcane-refreshment"].classIds, [8]);
});

test("Forever reward menus list every option without guaranteeing the first item", () => {
  for (const [id, ids] of [
    [1139, [6723, 270095]],
    [7488, [18491, 270124, 270125]],
    [92066, [279891, 279892]],
    [95924, [279903, 279905]],
    [95925, [279908, 279910, 279912]],
  ] as const) {
    const quest = Object.values(questFacts).find(q => q.id === id);
    assert.ok(quest);
    assert.deepEqual(quest.items.map(item => item.id), ids);
    assert.ok(quest.items.every(item => item.choice && item.qty === 1));
  }
});

test("Forever quest payouts keep exact copper amounts including partial silver", () => {
  const amounts = Object.values(questFacts).filter(q => q.copper !== null);
  assert.equal(amounts.length, 48);
  assert.equal(questFacts["the-lost-tablets-of-will"].copper, 13000);
  assert.equal(questFacts["a-wee-bit-o-necromancy"].copper, 23144);
  assert.equal(questFacts["panic-at-the-digsite"].copper, 9000);
});

test("quest faction and class restrictions can apply together", () => {
  const quests = Object.values(questFacts);
  assert.equal(quests.filter(q => q.faction === "alliance").length, 36);
  assert.equal(quests.filter(q => q.faction === "horde").length, 28);
  assert.equal(questFacts["the-test-of-righteousness-1654"].faction, "alliance");
  assert.equal(questFacts["panic-at-the-digsite"].faction, "alliance");
  assert.equal(questFacts["a-wee-bit-o-necromancy"].faction, null);
});

test("Forever entry levels distinguish client data from conflicting guide values", () => {
  assert.equal(questFacts["unending-torment"].min, 15);
  const temple = questFacts["into-the-temple-of-atal-hakkar"];
  assert.equal(temple.min, 38);
  assert.equal(temple.guideMin, 41);
});

test("Blackrock Depths uses the active Attunement to the Core record", () => {
  const quest = questFacts["attunement-to-the-core"];
  assert.equal(quest.id, 7487);
  assert.equal(quest.min, 55);
  assert.equal(quest.baseXp, 6600);
  assert.equal(quest.copper, 19800);
});

test("quest benefits show the player spell or access without exposing cleanup scripts", () => {
  assert.equal(questFacts["arcane-refreshment"].benefit.spellId, 10140);
  assert.match(questFacts["arcane-refreshment"].benefit.ru, /Сотворение воды/);
  assert.equal(questFacts["attunement-to-the-core"].benefit.spellId, 22877);
  assert.match(questFacts["attunement-to-the-core"].benefit.en, /Lothos/);
  assert.ok(!("benefit" in questFacts["the-eye-of-bhossca"]));
});

test("every preparation and pull quest gives actionable localized objectives", () => {
  for (const { objective } of Object.values(questFacts)) {
    assert.match(objective.ru, /[А-Яа-я]/);
    assert.match(objective.en, /[A-Za-z]/);
    assert.doesNotMatch(objective.en + objective.ru, /\$|undefined/);
    const amounts = (text: string) => text.match(/\d+/g) ?? [];
    assert.deepEqual(amounts(objective.en), amounts(objective.ru));
  }
  assert.match(questFacts["into-the-temple-of-atal-hakkar"].objective.en, /10 Atal/);
  assert.match(questFacts["open-the-maw"].objective.ru, /2 диверсантов и 4 стражей/);
  assert.match(questFacts["the-horn-of-xelthos"].objective.en, /alone/);
  assert.match(questFacts["the-eye-of-bhossca"].objective.ru, /одиночку/);
});

test("quest chains separate optional leads, joint requirements and faction variants", () => {
  const links = Object.values(questFacts).flatMap(q => "before" in q ? [q.before] : []);
  assert.equal(links.length, 46);
  assert.equal(links.filter(row => row.kind === "lead").length, 5);
  assert.deepEqual(links.filter(row => row.kind === "both").map(row => row.ids), [[92749, 92751], [95770, 95773]]);
  assert.ok(links.every(row => row.ru && row.en && row.ids.length > 0));
  assert.deepEqual(questFacts["into-the-temple-of-atal-hakkar"].before.ids, [1469]);
  assert.deepEqual(questFacts["get-to-the-roots-of-it-92344"].before.ids, [92345]);
  assert.deepEqual(questFacts["elemental-aid"].before.ids, [1531, 1532, 96136]);
});

test("catalog item IDs keep every source and exclude longer IDs in both languages", () => {
  for (const lang of ["en", "ru"] as const) {
    const items = allDungeons.flatMap(({ slug }) => {
      const guide = slug === "hall-of-thanes" ? { bosses: hallBosses, trash: hallTrash } : dungeonGuides[slug];
      const { stops } = pullModel(slug, guide, lang);
      return dungeonIndex(slug, lang, guide, stops).items;
    });
    for (const q of ["1292", " #1292 "]) {
      const exact = items.filter(([id]) => String(id) === lootQueryId(q));
      assert.deepEqual(exact.map(row => row[3]), ["Razorclaw the Butcher"]);
      assert.ok(items.some(([id]) => id === 12926));
    }
    const shared = items.filter(([id]) => String(id) === lootQueryId("#252455"));
    assert.ok(shared.length > 8);
    assert.ok(shared.some(row => row[3] === "Lorgus Jett"));
    for (const [id, name, alias] of items) {
      assert.ok(matchesLoot(String(id), { id, name: { en: name, ru: alias } }));
      assert.equal(lootQueryId("#" + id), String(id));
    }
  }
  assert.equal(lootQueryId("cleaver 1292"), undefined);
  assert.equal(lootQueryId(""), undefined);
});

import { dungeonAccess } from "../../components/wow/forever/dungeonAccess.ts";

test("entry requirements distinguish locked gates from optional wings and shortcuts", () => {
  for (const lang of ["ru", "en"] as const) {
    for (const slug of ["city-of-dalaran", "scholomance", "scarlet-monastery", "dire-maul", "blackrock-spire", "stratholme"]) {
      const access = dungeonAccess(slug, lang);
      assert.ok(access && access.every(text => text.length > 0));
      assert.match(access[1], lang === "ru" ? /[а-я]/ : /[a-z]/);
    }
    assert.equal(dungeonAccess("blackrock-depths", lang), undefined);
    assert.equal(dungeonAccess("ragefire-chasm", lang), undefined);
  }
});

test("inventory types have distinct bilingual options even when equipped in the same slot", () => {
  const types = [5, 15, 18, 20, 22, 23, 24, 26];
  for (const lang of ["en", "ru"] as const) {
    const options = lootSlotOptions([...types, 22, 23], lang);
    assert.deepEqual(options.map(row => Number(row.value)).sort((a,b) => a-b), types);
    assert.equal(new Set(options.map(row => row.label)).size, types.length);
  }
});
