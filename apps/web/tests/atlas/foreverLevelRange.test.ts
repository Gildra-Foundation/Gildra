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
