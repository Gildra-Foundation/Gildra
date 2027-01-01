import assert from "node:assert/strict";
import { test } from "node:test";
import { siteSearchIndex } from "../../lib/search/siteIndex.ts";
import { professionIndex } from "../../lib/data/wow/professionIndex.ts";
import { searchIndex } from "../../components/platform/search/siteSearchMatch.ts";

test("the first exact profession match belongs to the current edition in either language", () => {
  const index = siteSearchIndex();
  for (const lang of ["en", "ru"] as const) {
    for (const profession of professionIndex) {
      const match = searchIndex(index[lang], profession.name[lang])[0];
      assert.equal(match?.h, `/wow/professions/${profession.slug}`);
      assert.equal(match.d, "Midnight");
    }
    const forever = index[lang].filter(page => page.h.startsWith("/wow/forever/"));
    const match = searchIndex(forever, lang === "en" ? "Alchemy" : "Алхимия")[0];
    assert.equal(match?.h, "/wow/forever/professions/alchemy");
  }
});
