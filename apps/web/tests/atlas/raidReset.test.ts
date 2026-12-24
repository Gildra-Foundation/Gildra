import { test } from "node:test";
import assert from "node:assert/strict";
import { nextReset, parseRegion } from "../../components/wow/forever/raids/resets.ts";

test("regional weekly raid resets roll over at the exact instant", () => {
  const monday = Date.parse("2026-12-14T00:00Z");
  for (const [region, when] of [
    ["EU", "2026-12-16T04:00Z"], ["US", "2026-12-15T15:00Z"],
    ["KR", "2026-12-16T23:00Z"], ["TW", "2026-12-16T23:00Z"],
  ] as const) {
    const reset = Date.parse(when);
    assert.equal(nextReset(monday, region), reset);
    assert.equal(nextReset(reset - 1, region), reset);
    assert.equal(nextReset(reset, region), reset + 7 * 86400000);
  }
  assert.equal(nextReset(Date.parse("2027-03-26T10:00Z"), "EU"), Date.parse("2027-03-31T03:00Z"));
  assert.equal(nextReset(Date.parse("2027-11-06T09:00Z"), "US"), Date.parse("2027-11-09T15:00Z"));
});

test("a guest's region is Europe until a known one is saved", () => {
  assert.equal(parseRegion("KR"), "KR");
  for (const raw of [null, "", "eu", "CN"]) assert.equal(parseRegion(raw), "EU");
});
