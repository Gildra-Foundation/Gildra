import assert from "node:assert/strict";
import { test } from "node:test";
import { writeStoredJson } from "../../lib/client/stored.ts";
import { readRecentPages, rememberPage } from "../../components/platform/search/recentPages.ts";

test("one library record keeps its newest translated title, even with legacy duplicate visits", () => {
  const item = "/library/items/bd87b98c-1828-454f-a9cd-3b49d8016fd1/";
  const en = { h: item + "mote-of-light", t: "Mote of Light" };
  const ru = { h: item + "частица-света", t: "Частица света" };
  const other = { h: "/wow/map", t: "Map" };
  writeStoredJson("gildra-recent-pages", [ru, other, en]);
  assert.deepEqual(readRecentPages(), [ru, other]);
  rememberPage(en.h, en.t);
  assert.deepEqual(readRecentPages(), [en, other]);
});
