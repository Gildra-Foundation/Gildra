import assert from "node:assert/strict";
import test from "node:test";
import { updateLocalStudio } from "../../lib/wow/localRotationStudio.ts";
import { readStoredJson } from "../../lib/client/stored.ts";

test("independent local studio edits preserve the other tab's records and deletions", async () => {
  const key = "test-studio";
  const update = (fn: (rows: string[]) => string[]) =>
    updateLocalStudio(key, [] as string[], (value) => value as string[], fn);
  await update(() => ["Arcana 4"]);
  await Promise.all([update((rows) => [...rows, "B"]), update((rows) => [...rows, "C"])]);
  assert.deepEqual(readStoredJson(key), ["Arcana 4", "B", "C"]);
  await update((rows) => rows.filter((name) => name !== "B"));
  await update((rows) => [...rows, "D"]);
  assert.deepEqual(readStoredJson(key), ["Arcana 4", "C", "D"]);
});
