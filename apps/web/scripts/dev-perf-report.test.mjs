import { test } from "node:test";
import assert from "node:assert/strict";
import { compare } from "./dev-perf-report.mjs";

const rows = (js = 800, css = 300, img = 200, lcp = 500) => ({
  "/wow": { js: js * 1024, css: css * 1024, img: img * 1024, lcp },
});

test("allow floors and exact boundaries, ignore LCP noise", () => {
  assert.equal(compare(rows(), rows(880, 330, 300, 2000)).failed, false);
});

test("flag relative increases independently", () => {
  for (const row of [rows(881), rows(800, 331), rows(800, 300, 301)]) {
    assert.equal(compare(rows(), row).failed, true);
  }
});

test("absolute caps also apply without a baseline", () => {
  assert.equal(compare(null, rows()).failed, false);
  assert.equal(compare(null, rows(1801, 701, 2501)).failed, true);
});

test("fail closed on missing routes and measurements", () => {
  assert.throws(() => compare(rows(), {}));
  assert.throws(() => compare(rows(), { "/wow": {} }));
  assert.throws(() => compare(rows(), { "/ru": rows()["/wow"] }));
});
