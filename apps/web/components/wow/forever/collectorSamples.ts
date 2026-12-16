import { dropTables, dropTablesSource } from "./lootFrequency.ts";
import samples from "./collectorSamples.json";
import type { Lang } from "@/lib/i18n-paths";

type Observation = {
  source: string;
  groupBuild?: number;
  smallSample?: boolean;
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
  const { seen, trials, source, groupBuild } = sample;
  // EG Link group windows only count opened loot, not every kill.
  if (groupBuild) {
    const build = "1.60.1." + groupBuild;
    return {
      percent: 100 * seen / trials, seen, trials, source, groupBuild,
      member: { en: "Group loot windows · " + build, ru: "Открытия добычи в группе · " + build },
      href: "https://github.com/JIVESCORP/eg-link-output-wowf/blob/cc1a3c7a35079b9d1b5e4fdbbd742d7fbaad036a/data/wowf/" + build + "/loot.json",
    };
  }
  const { member } = sample;
  return { percent: 100 * seen / trials, seen, trials, member, source,
    ...(sample.smallSample ? { smallSample: true } : {}),
    href: source === dropTables ? dropTablesSource
      : source === "ForeverDB Collector" ? "https://github.com/foreverfraddons/forever-db/tree/05997533d604b07bdc8754808c06a72e9ae445aa/combed"
      : source === "Forever Scout" ? "https://guide.wow4ever.se/en/items/" + id
      : source === "Forever Twinking" ? "https://www.forevertwinking.com/items/" + id : "https://everlookdb.com/item/" + id };
}
