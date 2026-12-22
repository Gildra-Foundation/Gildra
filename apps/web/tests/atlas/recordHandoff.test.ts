import assert from "node:assert/strict";
import test from "node:test";
import { handOverRecord, takeHandedRecord } from "../../lib/library/recordHandoff.ts";

test("a handed record is taken once, by its own language", () => {
  const record = { id: "a", type: "item" };
  handOverRecord("a", "en_US", record, 0);
  assert.equal(takeHandedRecord("a", "ru_RU", 1), undefined);
  assert.equal(takeHandedRecord("a", "en_US", 1), record);
  assert.equal(takeHandedRecord("a", "en_US", 2), undefined);
});

test("a handed record is not a cache: it expires in seconds and the list stays short", () => {
  handOverRecord("old", "en_US", {}, 0);
  assert.equal(takeHandedRecord("old", "en_US", 10_001), undefined);
  for (let i = 0; i < 150; i += 1) handOverRecord(String(i), "en_US", { i }, 0);
  assert.equal(takeHandedRecord("49", "en_US", 1), undefined);
  assert.deepEqual(takeHandedRecord("50", "en_US", 1), { i: 50 });
  assert.deepEqual(takeHandedRecord("149", "en_US", 1), { i: 149 });
});
