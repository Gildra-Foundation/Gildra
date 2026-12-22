"use client";
import type { Lang } from "@/lib/i18n-paths";
import { useGuideQuery } from "../guideQuery";
import { raidEncounters } from "../instanceData";
import { InstanceLootTable, type LootItem } from "../InstanceLootTable";
import { matchesDropBoss } from "../lootSource";
import type { RaidId } from "./raidInfo";

/** The raid's drops; `?boss=3&raidItem=278441#loot` opens them on one item. */
export function RaidLootTable({ slug, lang, items }: { slug: RaidId; lang: Lang; items: LootItem[] }) {
  const params = useGuideQuery();
  const boss = raidEncounters[slug][Number(params.get("boss")) - 1] ?? "";
  const item = items.find(row => row.id === Number(params.get("raidItem")) && matchesDropBoss(row, boss));
  return <InstanceLootTable slug={slug} lang={lang} items={items} initialQuery={item?.name[lang]} raidBoss={item ? boss : ""} />;
}
