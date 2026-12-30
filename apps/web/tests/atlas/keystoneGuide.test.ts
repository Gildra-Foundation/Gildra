import assert from "node:assert/strict";
import { it } from "node:test";
import { libraryRecordView } from "@/components/library/libraryRecordView";
import { bossNeighbours, instanceBosses, type Relationship } from "@/components/database/recordSections";
import { recordWords } from "@/lib/library/recordSeo";

const encounter = (externalId: number, name: string) => ({ id: String(externalId), type: "encounter", externalId, name });

it("labels journal reference entries as guides in suggestions and titles", () => {
  for (const [lang, text, label] of [["en", "Affixes", /guide/i], ["ru", "Свойства", /справка/i]] as const) {
    const guide = encounter(2870, text);
    assert.match(libraryRecordView(guide, lang).typeLabel, label);
    assert.match(recordWords(guide, lang).title, label);
    assert.doesNotMatch(libraryRecordView({ ...guide, type: "spell" }, lang).typeLabel, label);
  }
});

it("keeps guide entries out of the boss list and skips them in both directions", () => {
  const entries = [encounter(10, "A"), encounter(2869, "Mythic Keystones"), encounter(2870, "Affixes"), encounter(20, "B")];
  const list: Relationship[] = entries.map((entity, order_index) => ({ entity, direction: "incoming", relation: "belongs_to", attributes: { order_index } }));
  assert.deepEqual(instanceBosses(list).map(row => row.entity.name), ["A", "B"]);
  assert.equal(bossNeighbours(list, "10").next?.name, "B");
  assert.equal(bossNeighbours(list, "20").previous?.name, "A");
  assert.equal(bossNeighbours(list, "2870").next, undefined);
});
