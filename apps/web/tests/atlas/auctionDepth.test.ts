import { test } from "node:test";
import assert from "node:assert/strict";
import { depthWindow, priceRows } from "../../components/wow/auction/auctionDepth.ts";
import { ladderCost } from "../../lib/wow/auctionMarketSummary.ts";

test("the price chart covers the purchase even past both display cutoffs", () => {
  const ladder = [[2, 95], [80, 3], [90, 2]] as const;
  assert.equal(depthWindow(ladder, 2, 10).units, 95);
  for (const wanted of [95, 96, 98, 99, 100, 120]) {
    const plot = depthWindow(ladder, 2, wanted);
    assert.deepEqual(ladderCost(plot.steps, wanted), ladderCost(ladder, wanted));
    assert.equal(plot.total, 100);
  }
  assert.equal(depthWindow(ladder, 2, 96).units, 98);
});

test("extended price rows include the entire ladder in purchase order", () => {
  const rows = priceRows(Array.from({ length: 60 }, (_, i) => [i + 1, 2] as const));
  assert.deepEqual(rows[12], { price: 13, qty: 2, total: 26 });
  assert.equal(rows.at(-1)?.total, 120);
});
