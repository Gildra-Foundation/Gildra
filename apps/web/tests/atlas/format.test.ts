import assert from "node:assert/strict";
import test from "node:test";
import { formatNumber, formatPercent } from "../../lib/format.ts";

test("numbers and shares follow the language", () => {
  assert.equal(formatNumber(1234567.891, "en"), "1,234,568");
  assert.equal(formatNumber(1234.5, "ru", 1), "1\u00a0234,5");
  assert.equal(formatNumber(3, "en", { signDisplay: "exceptZero" }), "+3");
  assert.equal(formatPercent(12, "en"), "12%");
  assert.equal(formatPercent(12, "ru", 1, true), "12,0%");
});
