import test from "node:test";
import assert from "node:assert/strict";
import { foreverTalents, talentRanks } from "../../lib/forever/talents/data.ts";
import { foreverTalentSpellPath } from "../../lib/forever/talents/links.ts";

test("the library has the exact effect for each linked talent rank in both languages", () => {
  for (const cls of foreverTalents.classes) for (const tree of cls.trees) for (const node of tree.nodes) {
    for (const [index, spellId] of node.rankSpellIds.entries()) {
      if (node.maxRanks === 1) {
        assert.equal(talentRanks(spellId), undefined);
        assert.equal(foreverTalentSpellPath("en", spellId), `/wow/forever/library/spell/${spellId}`);
        continue;
      }
      for (const lang of ["en", "ru"] as const) {
        assert.equal(talentRanks(spellId)?.[lang][index], node.descriptions[lang][index]);
        const path = foreverTalentSpellPath(lang, spellId, index + 1);
        assert.equal(path, `${lang === "ru" ? "/ru" : ""}/wow/forever/library/spell/${spellId}#rank-${index + 1}`);
      }
    }
  }
  for (const lang of ["en", "ru"] as const) {
    assert.match(talentRanks(1309969)![lang][0], /2%/);
    assert.match(talentRanks(1309969)![lang][4], /10%/);
  }
});
