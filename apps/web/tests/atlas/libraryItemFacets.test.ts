import assert from "node:assert/strict";
import { it } from "node:test";
import { incompatibleItemFacets } from "@/lib/library/itemFacets";

it("short-circuits incompatible item types regardless of order or additional filters", () => {
  const armor = "equipment/armor/cloth";
  const weapon = "equipment/weapons/staves";
  assert.ok(incompatibleItemFacets([armor, weapon]));
  assert.ok(incompatibleItemFacets([weapon, "classes/mage", armor]));
  for (const facets of [[], [armor], [weapon], [weapon, "equipment/slots/two-hand"], ["item-types/armor", armor]]) {
    assert.equal(incompatibleItemFacets(facets), false);
  }
});
