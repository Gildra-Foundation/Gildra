"use client";
import type { Lang } from "@/lib/i18n-paths";
import { useGuideQuery } from "../guideQuery";
import { raidEncounters } from "../instanceData";
import { InstanceLootTable, type LootItem } from "../InstanceLootTable";
import { matchesDropBoss } from "../lootSource";
import { raidBossName } from "./RaidFight";
import { raidCopy } from "./raidCopy";
import type { RaidId } from "./raidInfo";

/** The raid's drops; `?boss=3&raidItem=278441#loot` opens them on one item. */
export function RaidLootTable({ slug, lang, items }: { slug: RaidId; lang: Lang; items: LootItem[] }) {
  const params = useGuideQuery();
  const boss = raidEncounters[slug][Number(params.get("boss")) - 1] ?? "";
  const item = items.find(row => row.id === Number(params.get("raidItem")) && matchesDropBoss(row, boss));
  const roster = raidEncounters[slug];
  const missing = roster.filter(name => !items.some(row => row.boss === name));
  const coverage = missing.length ? raidCopy[lang].lootCoverage(roster.length - missing.length, roster.length,
    missing.map(name => raidBossName(name, lang))) : undefined;
  return <InstanceLootTable coverage={coverage} slug={slug} lang={lang} items={items} initialQuery={item?.name[lang]} raidBoss={item ? boss : ""} />;
}
