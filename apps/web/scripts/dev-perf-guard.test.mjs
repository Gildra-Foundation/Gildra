import assert from "node:assert/strict";
import { test } from "node:test";
import { compareTimings } from "./dev-perf-guard.mjs";

for (const name of ["lcp", "cards", "inp"]) {
  test("detect sustained changes and ignore a single outlier for " + name, () => {
    const key = "390 /wow/example " + name;
    const compare = values => compareTimings({[key]: [200, 202, 205, 206, 210]}, {[key]: values}).failed;
    assert.equal(compare([310, 306, 340, 302, 307]), true);
    assert.equal(compare([190, 202, 2000, 205, 217]), false);
    assert.equal(compare([200, 201, 310, 320, 330]), false);
  });
}
test("distinguish unreported INP from missing page timing", () => {
  const old = [200, 202, 205, 206, 210];
  assert.match(compareTimings({"page inp": old}, {}).markdown, /insufficient data/);
  assert.throws(() => compareTimings({"page lcp": old}, {}));
  assert.throws(() => compareTimings(null, {"page cards": [...old.slice(1), NaN]}));
  assert.equal(compareTimings(null, {"page lcp": old}).failed, false);
});
