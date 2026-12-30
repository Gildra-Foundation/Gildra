import assert from "node:assert/strict";
import { it } from "node:test";
import { parseQuantity } from "../../lib/wow/auctionMarketCompare.ts";

it("keeps invalid quantity drafts out of the committed price calculation", () => {
  for (const draft of ["", "0", "1.5", "-1", "1e2", "1000001"]) assert.equal(parseQuantity(draft), null);
  for (const draft of ["1", "74", "1000000"]) assert.equal(parseQuantity(draft), Number(draft));
});
