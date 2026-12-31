import test from "node:test";
import assert from "node:assert/strict";
import { createDungeonSearch, matchesSearch, matchesLevel, matchesLoot, validDungeonLevel } from "../../components/wow/forever/foreverFilters.ts";
import { bossLootQuery } from "../../components/wow/forever/lootSource.ts";
import { instanceName } from "../../components/wow/forever/instanceLocalization.ts";
import { newDungeons, returningDungeonDetails } from "../../components/wow/forever/instanceData.ts";
import { changesHref, readChangeQuery } from "../../components/wow/forever/classes/query.ts";
import { changeStatuses } from "../../data/wow/forever/classes/model.ts";

test("the class change form accepts every listed status, including moved, and rejects invalid input", () => {
  for (const status of changeStatuses) assert.equal(readChangeQuery({ status }).status, status);
  assert.equal(readChangeQuery({ status: "moved" }).status, "moved");
  assert.equal(readChangeQuery({ status: "unsupported" }).status, "");
  assert.equal(readChangeQuery({ status: ["moved", "removed"] }).status, "");
});

test("all 28 dungeons remain unique and searchable by English and Russian names", () => {
  const rows = [...newDungeons, ...returningDungeonDetails];
  assert.equal(new Set(rows.map(row => row.slug)).size, 28);
  for (const row of rows) {
    const ru = instanceName(row.name, "ru");
    assert.doesNotMatch(ru, /[a-z]/i, row.slug);
    assert.doesNotMatch(instanceName(row.location, "ru"), /[a-z]/i, row.slug);
    assert.equal(instanceName(row.name, "en"), row.name);
    assert.match(ru, /[а-яё]/i);
    assert.ok(matchesSearch(row.name, [row.name, ru]));
    assert.ok(matchesSearch(ru, [row.name, ru]));
  }
});
test("search tolerates apostrophe and ё variants, multiple terms and empty input", () => {
  assert.ok(matchesSearch("zul'farrak", ["Zul’Farrak"]));
  assert.ok(matchesSearch("черной глубины", ["Глубины Чёрной горы"]));
  assert.ok(matchesSearch("", ["Hall of Thanes"]));
  assert.equal(matchesSearch("not a dungeon", ["The Deadmines"]), false);
});
test("recommended level boundaries are inclusive and never replaced with entrance requirements", () => {
  assert.ok(matchesLevel("13", 13, 18)); assert.ok(matchesLevel("18", 13, 18));
  assert.equal(matchesLevel("12", 13, 18), false); assert.equal(matchesLevel("19", 13, 18), false);
  assert.ok(matchesLevel("", 13, 18));
});
test("unknown names stay English and locations translate by segment", () => {
  assert.equal(instanceName("Unknown", "ru"), "Unknown");
  assert.equal(instanceName("Shaper's Terrace", "ru"), "Терраса Создателя");
  assert.equal(instanceName("Hall of Thanes", "ru"), instanceName("The Hall of Thanes", "ru"));
  assert.equal(instanceName("Ironforge · Dun Morogh", "ru"), "Стальгорн · Дун Морог");
  assert.equal(instanceName("The Deadmines", "en"), "The Deadmines");
});

test("Guide loot resolves exact item IDs and both localized names", () => {
  const ring = { id: 278498, name: { en: "Astraea’s Promise", ru: "Обещание Астреи" } };
  for (const q of ["278498", " #278498 ", "astraea's", "Астреи", "обещание 278498", ""]) {
    assert.ok(matchesLoot(q, ring), q);
  }
  for (const q of ["27849", "8498", "278499", "#278499", "несуществующий"]) {
    assert.ok(!matchesLoot(q, ring), q);
  }
});

test("Boss loot navigation clears the previous item, slot and level but keeps gear preferences", () => {
  const prior = { lootSlot: "1", lootSearch: "278498", lootLevel: "18", raidItem: "278498", showDrops: "all", player: "mage", spec: "fire" };
  for (const source of ["Time-Lost Battalion", "encounter:The Seven"]) {
    assert.deepEqual({ ...prior, ...bossLootQuery(source) }, {
      lootFrom: source, lootSlot: "", lootSearch: "", raidItem: "", lootLevel: "", showDrops: "", player: "mage", spec: "fire",
    });
  }
});

test("combines cached dungeon names with hit and loot terms across searches", () => {
  const match = createDungeonSearch();
  const dungeon = { search: ["Чёрная гора", "Blackrock"] };
  const hit: [string, string, string] = ["Тень", "Shadow", "pull-1"];
  assert.ok(match("черная shadow").hit(dungeon, hit));
  assert.ok(match("тень blackrock").hit(dungeon, hit));
  assert.ok(!match("тень blackrock").direct(dungeon));
  assert.ok(!match("тень пустота").hit(dungeon, hit));
  assert.ok(match("blackrock 123 меч").item(dungeon, [123, "Меч", "Sword", "Boss", "Босс", 1, 60]));
  assert.ok(match("").direct(dungeon));
});

test("dungeon level edits apply only a whole playable level or an explicit reset", () => {
  for (const value of ["", "1", "13", "60"]) assert.ok(validDungeonLevel(value));
  for (const value of ["0", "-1", "61", "100", "3.5", "1e1", "abc"]) assert.equal(validDungeonLevel(value), false);
});

test("class links keep applied filters and restart pagination", () => {
  const query = readChangeQuery({ kind: "talent", status: "moved", q: "Fire & Лёд", page: "4" });
  const href = changesHref("/ru/wow/forever/changes", query, "mage");
  const url = new URL(href, "https://wowarcana.com");
  assert.equal(url.hash, "#changes");
  assert.deepEqual(Object.fromEntries(url.searchParams), { class: "mage", kind: "talent", status: "moved", q: "Fire & Лёд" });
  assert.equal(changesHref("/wow/forever/classes/mage", {}, undefined, 2), "/wow/forever/classes/mage?page=2#changes");
});

import { readRankingDraft } from "../../components/wow/forever/tierLists/rankingDraft.ts";

test("personal tier lists restore moved and unranked classes and ignore malformed drafts", () => {
  const draft = { S: [], A: ["mage"], B: [], C: ["hunter", "warrior"] };
  assert.deepEqual(readRankingDraft(JSON.stringify(draft)), draft);
  for (const raw of [null, "{", "null", "[]", "{}", JSON.stringify({...draft, A: [1]})]) {
    assert.equal(readRankingDraft(raw), undefined);
  }
});
