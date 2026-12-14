import { dropTables, dropTablesSource } from "./lootFrequency.ts";
import samples from "./collectorSamples.json";
import type { Lang } from "@/lib/i18n-paths";

type Observation = {
  source: string;
  npc: number;
  seen: number;
  trials: number;
  member?: Record<Lang, string>;
};
const byDungeon: Record<string, Record<string, Observation>> = samples;

// Single-source observations only. Do not combine counts from overlapping feeds.
export function collectorSample(slug: string, boss: string, id: number) {
  const sample = byDungeon[slug]?.[boss + "/" + id];
  if (!sample) return undefined;
  const { seen, trials, member, source } = sample;
  return { percent: 100 * seen / trials, seen, trials, member, source,
    href: source === dropTables ? dropTablesSource
      : source === "ForeverDB Collector" ? "https://github.com/foreverfraddons/forever-db/tree/cfb0d81d9c94b7389cd2eb33f73ed75a15a286fd/combed"
      : source === "Forever Scout" ? "https://guide.wow4ever.se/en/items/" + id
      : source === "Forever Twinking" ? "https://www.forevertwinking.com/items/" + id : "https://everlookdb.com/item/" + id };
}
