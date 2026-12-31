import assert from "node:assert/strict";
import { test } from "node:test";
import { previewRoster, readDrafts, storeDrafts, switchDraft } from "../../lib/wow/raidComposition/drafts.ts";
import { encodeRoster, TYPICAL_MYTHIC } from "../../lib/wow/raidComposition/model.ts";

test("the 21st flex player survives Mythic, edits, reload and a return to flex", () => {
  const saved = { size: "mythic", r: encodeRoster(TYPICAL_MYTHIC) };
  const flex = switchDraft(readDrafts(new URLSearchParams(), saved), "flex");
  flex.roster[20] = "balance-druid";
  const mythic = switchDraft(flex, "mythic");
  assert.equal(mythic.roster.length, 20);
  mythic.roster[2] = null;
  const reloaded = readDrafts(new URLSearchParams({ r: encodeRoster(mythic.roster) }), storeDrafts(mythic));
  assert.deepEqual(switchDraft(reloaded, "flex").roster, flex.roster);
  assert.equal(encodeRoster(switchDraft(reloaded, "flex").roster), saved.r + "g");
  assert.equal(reloaded.roster[2], null);
});

test("a shared roster overrides only its own size and clears stay empty", () => {
  const shared = new URLSearchParams("size=flex&r=ga");
  const fresh = readDrafts(shared, null);
  assert.equal(encodeRoster(switchDraft(fresh, "mythic").roster), "ga");
  const draft = readDrafts(shared, { size: "mythic", r: "" });
  assert.equal(encodeRoster(switchDraft(draft, "mythic").roster), "");
  assert.equal(encodeRoster(readDrafts(new URLSearchParams(), storeDrafts(draft)).roster), "ga");
});

test("the roster shortcut describes occupancy in the selected language", async () => {
  const { raidCompositionCopy } = await import("../../components/wow/raidComposition/raidCompositionCopy.ts");
  assert.equal(raidCompositionCopy.ru.rosterCount(20, 20), "Состав · 20 из 20");
  assert.equal(raidCompositionCopy.en.rosterCount(21, 30), "Roster · 21 of 30");
  assert.match(raidCompositionCopy.ru.added("Друид (Баланс)", 5), /Друид \(Баланс\).*5/);
});

test("opening an older roster is a preview until explicitly adopted", () => {
  const saved = { size: "mythic", r: "grNcsL", other: "ga" };
  const open = (query: string) => readDrafts(new URLSearchParams(query), saved);
  assert.equal(previewRoster(open("r=gr"), saved), true);
  assert.equal(previewRoster(open("size=flex&r=ga"), saved), true);
  assert.equal(previewRoster(open("r=grNcsL"), saved), false);
  assert.equal(previewRoster(open(""), saved), false);
  assert.equal(previewRoster(open("r=gr"), null), false);
  assert.deepEqual(storeDrafts(open("")), saved);
});
