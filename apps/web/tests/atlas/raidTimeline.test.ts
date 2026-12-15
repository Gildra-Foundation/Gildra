import { test } from "node:test";
import assert from "node:assert/strict";
import timeline from "../../components/wow/forever/raids/timeline.json" with { type: "json" };
import { tactics } from "../../components/wow/forever/raids/tactics.ts";

test("timelines cover documented bosses only and include both languages and a time reference", () => {
  assert.deepEqual(new Set(Object.keys(timeline)), new Set(Object.keys(tactics).filter(name => tactics[name].notes)));
  for (const {base, events, href} of Object.values(timeline)) {
    assert.match(base, /^(pull|active|squall|rot|hull)$/);
    assert.equal(new URL(href).host, "pullplan.net");
    for (const e of events) assert.ok(e.at && e.name.ru && e.name.en && e.action.ru && e.action.en);
  }
});

import extra from "../../components/wow/forever/raids/supplementalRates.json" with { type: "json" };
import drops from "../../components/wow/forever/raids/drops.json" with { type: "json" };

test("supplementary percentages are tied to the exact encounter and journal item", () => {
  for (const [boss, items] of Object.entries(extra)) {
    const encounter = Object.values(drops).flat().find(b => b.boss === boss);
    assert.ok(encounter);
    for (const [id, value] of Object.entries(items)) {
      assert.ok(encounter.items.some(item => item.id === Number(id)));
      assert.ok(value.percent > 0 && value.percent <= 100);
      assert.match(new URL(value.href).hostname, /^(www\.neverff\.com|pullplan\.net)$/);
    }
  }
});

import { changeWeek, readWeeks } from "../../components/wow/forever/raids/raidProgress.ts";

test("local raid kills can be undone and roll into history at the regional reset", () => {
  const now = Date.UTC(2026, 11, 14);
  const first = changeWeek([], "EU", now, "Bandalar");
  assert.deepEqual(changeWeek(first, "EU", now, "Bandalar"), []);
  assert.deepEqual(readWeeks(JSON.stringify(first), ["Bandalar"]), first);
  assert.deepEqual(readWeeks("invalid", []), []);
  const next = changeWeek(first, "EU", first[0].reset, "Bandalar");
  assert.equal(next.length, 2);
  assert.ok(next[0].reset > next[1].reset);
});

import { fightLayouts } from "../../components/wow/forever/formationCopy.ts";

test("encounter layouts cover the same fights as verified timing notes", () => {
  assert.deepEqual(new Set(Object.keys(fightLayouts)), new Set(Object.keys(timeline)));
  assert.equal(fightLayouts.Onyxia.length, 3);
});

import samples from "../../components/wow/forever/observedDrops.json" with { type: "json" };

test("Hyjal samples identify the exact item and the correct member of a shared fight", () => {
  for (const [key, record] of Object.entries(samples["hyjal-summit"])) {
    const [boss, item] = key.split("/");
    const encounter = drops["hyjal-summit"].find(row => row.boss === boss);
    assert.ok(encounter);
    assert.ok(encounter?.items.some(row => row.id === Number(item)), key);
    assert.ok(record.source === "item=" + item || record.source === "npc=" + encounter.npcId);
    assert.ok(record.seen > 0 && record.trials >= record.seen);
    if (boss === "Council of Thorns" || boss === "Time-Lost Battalion") {
      assert.ok("member" in record && record.member.ru && record.member.en);
    }
  }
});

test("Summon Tears uses the boss cast, not the triggered individual tear", () => {
  const tears = timeline["Well of Sorrow"].events.find(e => e.name.en === "Summon Tears");
  assert.deepEqual(tears?.spell, { id: 1293400, cast: 0 });
  assert.equal(tears?.at, "30–31");
});

import { matchesRaidSearch } from "../../components/wow/forever/raids/raidSearch.ts";

test("both Power Overwhelming IDs resolve to the same event without treating the aura as the boss cast", () => {
  const event = timeline["Well of Sorrow"].events[0];
  assert.deepEqual(event.spell, { id: 1311134, cast: 3 });
  assert.deepEqual(event.aura, { id: 1293537, cast: 0, school: "frost" });
  const row = { name: event.name, note: "", spell: event.spell.id, aura: event.aura?.id };
  for (const q of ["#1293537", "1311134", event.name.ru, event.name.en]) assert.ok(matchesRaidSearch(q, row));
  assert.equal(matchesRaidSearch("129353", row), false);
});

test("Nythus marks the disabling Brambles effect at its first observed timing", () => {
  const brambles = timeline["Nythus the Dreambound"].events.find(e => e.name.en === "Crushing Brambles");
  assert.deepEqual(brambles?.spell, { id: 1271000, cast: 0, school: "nature" });
  assert.equal(brambles?.at, "30–34");
});

test("the first Wild King transformation offers three alternatives distinct from Wild Form", () => {
  const opening = timeline["The Wild King"].events[0];
  assert.equal(opening.at, "23");
  assert.deepEqual(opening.related?.map(s => [s.spell.id, s.spell.cast]), [[1268815, 3], [1268774, 3], [1268826, 3]]);
});

test("phase-specific spells have unique search anchors, casts and instructions for both languages", () => {
  for (const { events } of Object.values(timeline)) {
    for (const event of events) {
      if (!("related" in event) || !event.related) continue;
      const ids = new Set<number>();
      for (const { name, spell, action } of event.related) {
        assert.ok(name.ru && name.en && action.ru && action.en);
        assert.ok(spell.cast >= 0 && spell.id > 0 && !ids.has(spell.id));
        ids.add(spell.id);
      }
    }
  }
});
