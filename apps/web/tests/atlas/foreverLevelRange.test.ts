import assert from "node:assert/strict";
import test from "node:test";
import { correctedLevelRange } from "../../components/wow/forever/library/levelRange.ts";

test("the corrective search swaps the levels without losing name, quality or relation", () => {
  const filters = { type: "item", q: "Красный & blue", quality: "0", related: "npc:3", edge: "drops" };
  const query = { ...filters, minLevel: "60", maxLevel: "1", page: "4" };
  const corrected = new URLSearchParams(correctedLevelRange(query));
  assert.deepEqual(Object.fromEntries(corrected), { ...filters, minLevel: "1", maxLevel: "60" });
  for (const maxLevel of ["", "60", "61", undefined]) {
    assert.equal(correctedLevelRange({ ...query, maxLevel }), undefined);
  }
});

test("equivalent integer formats still swap conflicting item-level bounds", () => {
  for (const minLevel of ["80", "80.0", "0080", "8e1"]) {
    assert.equal(correctedLevelRange({minLevel, maxLevel:"1.0"}), "minLevel=1&maxLevel=80");
  }
  for (const minLevel of ["8.5", "0x80", "-10", "1e90", "Infinity"]) {
    assert.equal(correctedLevelRange({minLevel, maxLevel:"1"}), undefined);
  }
});
