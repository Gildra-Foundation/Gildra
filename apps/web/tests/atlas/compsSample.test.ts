import { test } from "node:test";
import assert from "node:assert/strict";
import { communityCopy, keyRangeLabel } from "../../components/wow/mythicCommunity/communityCopy.ts";
import { runsSearch } from "../../lib/games/wow/mythicPlusRunsTypes.ts";

test("the small sample points to matching runs without creating a repeated range", () => {
  assert.equal(keyRangeLabel(25, 25), "+25");
  assert.equal(keyRangeLabel(22, 25), "+22–25");
  assert.equal(runsSearch({region: "kr", minLevel: 25}), "?region=kr&minLevel=25");
  for (const copy of Object.values(communityCopy)) {
    assert.match(copy.comps.threshold(3), /3/);
    assert.match(copy.comps.threshold(10), /10/);
    assert.ok(copy.comps.viewRuns);
  }
});
