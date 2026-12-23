import entries from "@/components/wow/forever/dungeonEntry.json";
import facts from "@/components/wow/forever/questFacts.json";
import { FOREVER_BUILD, type ForeverRecord } from "./contract";

// Guides also cover quests absent from the bundled library snapshot.
const byId = new Map<number, ForeverRecord>();
for (const [slug, dungeon] of Object.entries(entries)) {
  for (const quest of dungeon.quests) {
    const key = quest.url.split("/").pop()!;
    const info = facts[key as keyof typeof facts];
    if (!info || byId.has(info.id)) continue;
    byId.set(info.id, {
      type: "quest", id: info.id, edition: "forever", build: FOREVER_BUILD,
      name: { en: quest.en, ru: quest.ru }, description: info.objective,
      requiredLevel: info.min, facts: { dungeonGuide: slug }, relations: [],
    });
  }
}

export function dungeonQuest(id: number) {
  return byId.get(id) ?? null;
}
