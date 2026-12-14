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
