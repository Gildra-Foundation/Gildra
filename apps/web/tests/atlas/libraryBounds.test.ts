import assert from "node:assert/strict";
import { test } from "node:test";
import { invalidLibraryBounds, levelInterval, reversedBounds } from "../../lib/library/levelBounds.ts";

test("library level ranges are numeric, inclusive and independent", () => {
  for (const [from, to] of [["", ""], ["20", ""], ["", "0"], ["9", "10"], ["40", "40"]]) {
    assert.equal(reversedBounds(from, to), false);
  }
  assert.equal(invalidLibraryBounds({ minLevel: "80", maxLevel: "20" }), true);
  assert.equal(invalidLibraryBounds({ minRequiredLevel: "12", maxRequiredLevel: "0" }), true);
  assert.equal(invalidLibraryBounds({ minLevel: "80", maxRequiredLevel: "20" }), false);
});

test("parsed suggestion bounds reject reversed ranges including a zero upper limit", () => {
  assert.equal(invalidLibraryBounds({ minLevel: 80, maxLevel: 12 }), true);
  assert.equal(invalidLibraryBounds({ minRequiredLevel: 12, maxRequiredLevel: 0 }), true);
  assert.equal(invalidLibraryBounds({ minLevel: 80, maxLevel: 80 }), false);
  assert.equal(invalidLibraryBounds({ minLevel: 80 }), false);
});

test("level filters show exact, open-ended and closed intervals including zero", () => {
  assert.equal(levelInterval("", ""), "");
  assert.equal(levelInterval("80", "90"), "80–90");
  assert.equal(levelInterval("0", ""), "≥ 0");
  assert.equal(levelInterval("", "50"), "≤ 50");
  assert.equal(levelInterval("80", "80"), "80");
});
