import assert from "node:assert/strict";
import { test } from "node:test";
import { writeStored, writeStoredJson } from "../../lib/client/stored.ts";
import { clearSearchHistory, readRecentPages, readRecentQueries, rememberPage, rememberQuery } from "../../components/platform/search/recentPages.ts";

test("one library record keeps its newest translated title, even with legacy duplicate visits", () => {
  writeStored("gildra-consent", "accepted");
  const item = "/library/items/bd87b98c-1828-454f-a9cd-3b49d8016fd1/";
  const en = { h: item + "mote-of-light", t: "Mote of Light" };
  const ru = { h: item + "частица-света", t: "Частица света" };
  const other = { h: "/wow/map", t: "Map" };
  writeStoredJson("gildra-recent-pages", [ru, other, en]);
  assert.deepEqual(readRecentPages(), [ru, other]);
  rememberPage(en.h, en.t);
  assert.deepEqual(readRecentPages(), [en, other]);
});

test("search history is opt-in and clearing it does not reset consent", () => {
  clearSearchHistory();
  for (const consent of [null, "declined"]) {
    writeStored("gildra-consent", consent);
    rememberQuery("ore");
    rememberPage("/wow/auction", "Auction");
    assert.deepEqual(readRecentQueries(), []);
    assert.deepEqual(readRecentPages(), []);
  }
  writeStored("gildra-consent", "accepted");
  rememberQuery("ore");
  rememberPage("/wow/auction", "Auction");
  assert.deepEqual(readRecentQueries(), ["ore"]);
  assert.equal(readRecentPages().length, 1);
  clearSearchHistory();
  assert.deepEqual(readRecentQueries(), []);
  assert.deepEqual(readRecentPages(), []);
  rememberQuery("herb");
  assert.deepEqual(readRecentQueries(), ["herb"]);
});

test("revoking consent stops new entries without erasing old ones and can be reversed", () => {
  clearSearchHistory();
  writeStored("gildra-consent", "accepted");
  rememberQuery("ore");
  writeStored("gildra-consent", "declined");
  rememberQuery("cloth");
  assert.deepEqual(readRecentQueries(), ["ore"]);
  writeStored("gildra-consent", "accepted");
  rememberQuery("herb");
  assert.deepEqual(readRecentQueries(), ["herb", "ore"]);
});
