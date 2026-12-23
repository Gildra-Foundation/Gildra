import assert from "node:assert/strict";
import test from "node:test";
import buffs from "../../data/wow/rotation/buffs-ru.json" with { type: "json" };
import catalog from "../../data/wow/forever/professions/catalog.json" with { type: "json" };
import { instanceName } from "../../components/wow/forever/instanceLocalization.ts";
import { spellCost, spellRank, spellSchool } from "../../lib/forever/database/spellFacts.ts";

test("Forever spell facts read in Russian and keep the game's words in English", () => {
  assert.equal(spellRank("Rank 3", "ru"), "Уровень 3");
  assert.equal(spellRank("Any Pet - Rank 2", "ru"), "Любой питомец, Уровень 2");
  assert.equal(spellRank("Rank 3", "en"), "Rank 3");
  assert.equal(spellRank("QASpell", "en"), undefined);
  assert.equal(spellSchool("Fire/Shadow", "ru"), "Огонь / Тьма");
  assert.equal(spellCost("25 Energy · 1 Combo Point", "ru"), "25 ед. энергии · очки серии приемов: 1");
});

test("every zone of a Forever trainer has a Russian name", () => {
  const zones = new Set(catalog.professions.flatMap(profession => profession.trainers.map(trainer => trainer.zone)).filter(Boolean) as string[]);
  assert.deepEqual([...zones].filter(zone => /[a-z]/i.test(instanceName(zone, "ru"))), []);
});

test("names of rotation effects are Russian", () => {
  assert.ok(Object.values(buffs).every(name => /^[А-ЯЁа-яё !-]+$/.test(name)));
});

test("the Forever picker uses the guide name for the temple", () => {
  const name = "The Temple of Atal'Hakkar";
  assert.equal(instanceName(name, "ru"), instanceName("Sunken Temple", "ru"));
  assert.equal(instanceName(name, "en"), name);
});
