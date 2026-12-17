import test from "node:test";
import assert from "node:assert/strict";
import combatRecords from "../../components/wow/forever/raids/combatLog.json";
import chaseItems from "../../components/wow/forever/raids/chaseItems.json";
import raidDrops from "../../components/wow/forever/raids/drops.json";
import { currentRealm, realmsFor, linksFor } from "../../components/platform/navigation/navigationMap.ts";
import { newDungeons, returningDungeons, foreverRaids } from "../../components/wow/forever/instanceData.ts";

test("Forever menus stay within their portal, including localized detail routes", () => {
  for (const path of ["/wow/forever", "/ru/wow/forever/raids", "/wow/forever/dungeons/hall-of-thanes"]) {
    const realms = realmsFor("ru", path);
    assert.equal(realms.length, 7);
    assert.ok(realms.every(realm => linksFor(realm, "ru").every(link => link.href.startsWith("/wow/forever/"))));
  }
  assert.ok(realmsFor("en", "/wow/mythic-plus").some(realm => realm.id === "mythic"));
  assert.equal(currentRealm("/wow/forever/raids")?.realm.id, "forever-raids");
  assert.equal(currentRealm("/wow/forever/dungeons")?.realm.id, "forever-dungeons");
});
test("catalog preserves official new dungeon bands and raid sizes", () => {
  assert.equal(newDungeons.length, 9);
  assert.equal(returningDungeons.length, 19);
  assert.equal(new Set(newDungeons.map(d => d.name)).size, 9);
  assert.ok(newDungeons.every(d => d.min >= 13 && d.min <= d.max && d.max <= 60));
  assert.deepEqual(foreverRaids.map(r => [r.players, r.bosses]), [[10,8],[20,13],[40,1]]);
});

test("Each documented chase drop belongs to its own encounter and stays separate from rates", () => {
  const encounters = Object.values(raidDrops).flat();
  assert.equal(Object.keys(chaseItems).length, 19);
  assert.equal(new Set(Object.values(chaseItems)).size, 19);
  for (const [boss, id] of Object.entries(chaseItems)) {
    assert.ok(Number.isInteger(id));
    assert.ok(encounters.find(row => row.boss === boss)?.items.some(item => item.id === id), boss);
  }
  assert.equal(chaseItems["Time-Lost Battalion"], 278498);
  assert.equal(chaseItems.Onyxia, 279047);
});

test("raid observations stay on the measured floors without implying a route", () => {
  const count = (id: string) => combatRecords.filter(r => r.raid === id).flatMap(r => r.positions).length;
  assert.equal(count("barrow-deeps"), 161);
  assert.equal(count("onyxias-lair"), 32);
  assert.equal(count("hyjal-summit"), 0);
  assert.equal(new Set(combatRecords.map(row => row.id)).size, 44);
  for (const { positions } of combatRecords) {
    assert.ok(positions.length > 0);
    assert.equal(new Set(positions.map(point => point.join(","))).size, positions.length);
    assert.ok(positions.every(point => point.length === 2 && point.every(v => v > 0 && v < 100)));
  }
  assert.deepEqual(combatRecords.find(row => row.id === 10184)?.positions, [[67.67, 42.1], [67.99, 38.05]]);
  assert.deepEqual(combatRecords.find(row => row.id === 259867)?.positions, [[45.85, 51]]);
});

test("later raid hotfixes retain the December 10 notes and mark changed Anara timings", async () => {
  const { latestChanges, notes, anaraTiming } = await import("../../components/wow/forever/raids/raidChangesCopy.ts");
  for (const lang of ["en", "ru"] as const) {
    for (const name of ["Anara Chillwind", "Well of Sorrow", "hyjal-summit"]) {
      assert.ok(notes[name][lang]);
      assert.ok(latestChanges[name].note[lang]);
      assert.ok(latestChanges[name].date[lang].includes("16"));
    }
    assert.match(latestChanges.Amethrax.note[lang], /15/);
    assert.match(latestChanges["Nythus the Dreambound"].note[lang], /25/);
    assert.match(anaraTiming[lang], lang === "en" ? /three players/ : /трёх игроков/);
  }
});
