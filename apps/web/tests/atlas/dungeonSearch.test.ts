import assert from "node:assert/strict";
import { test } from "node:test";
import { siteSearchIndex } from "../../lib/search/siteIndex.ts";
import { searchIndex } from "../../components/platform/search/siteSearchMatch.ts";

test("Forever instances never appear in the seasonal Mythic+ group", () => {
  const index = siteSearchIndex();
  for (const lang of ["en", "ru"] as const) {
    const hit = searchIndex(index[lang], lang === "en" ? "Ragefire Chasm" : "Огненная пропасть")
      .find(row => row.h.endsWith("/dungeons/ragefire-chasm"));
    assert.equal(hit?.g, "foreverDungeon");
    assert.ok(index[lang].some(row => row.g === "dungeon"));
    for (const row of index[lang]) {
      if (row.g === "dungeon") assert.ok(row.h.startsWith("/wow/mythic-plus/"));
      if (row.h.startsWith("/wow/forever/dungeons/")) assert.equal(row.g, "foreverDungeon");
    }
  }
});
