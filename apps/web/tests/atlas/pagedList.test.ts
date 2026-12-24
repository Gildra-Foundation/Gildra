import assert from "node:assert/strict";
import test from "node:test";
import { appendRows, keptList } from "../../lib/client/usePagedList.ts";

test("the next page adds only the rows the list does not have", () => {
  const rows = [{ id: "a" }, { id: "b" }];
  assert.deepEqual(appendRows(rows, [{ id: "b" }, { id: "c" }]).map((row) => row.id), ["a", "b", "c"]);
  assert.deepEqual(rows.length, 2);
});

test("kept rows return only to the list they were loaded for", () => {
  const kept = { first: "a", extra: [{ id: "c" }], next: "cursor", y: 400 };
  assert.equal(keptList(kept, "a"), kept);
  assert.equal(keptList(kept, "z"), null);
  for (const broken of [null, {}, { first: "a" }, { first: "a", extra: "c" }]) assert.equal(keptList(broken, "a"), null);
});
