import test from "node:test";
import assert from "node:assert/strict";
import { batchQuantity } from "../../components/wow/forever/professions/batch.ts";
import { professionBySlug } from "../../lib/forever/guides/professions.ts";

test("the output and each reagent use the same craft count", () => {
  for (const [slug, id, totals] of [["leatherworking", 2149, ["20", "10"]], ["alchemy", 1245250, ["10", "10"]]] as const) {
    const recipe = professionBySlug(slug)!.recipes.find(row => row.id === id)!;
    assert.deepEqual(recipe.reagents.map(row => batchQuantity(row, 10)), totals);
    assert.equal(batchQuantity(recipe.output!, 10), "10");
    assert.equal(batchQuantity(recipe.output!, 1), "1");
  }
  assert.equal(batchQuantity({ quantity: 1, quantityRange: [1, 3] }, 10), "10–30");
});
