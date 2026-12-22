import { chestSample } from "./chestSamples";
import { collectorSample } from "./collectorSamples";
import { observedDrop } from "./observedDrops";
import extraRates from "./dungeonRates.json";
import itemNames from "./dungeonItemRu.json";
import type { Lang } from "@/lib/i18n-paths";
import { foreverRecordPath } from "@/lib/forever/database/contract";
import { withRussianEffects } from "@/lib/forever/database/effects";
import { foreverRecord } from "@/lib/forever/database/server";
import { foreverDropRates } from "@/lib/data/wow/foreverDropRates";
import { frequency } from "@/lib/wow/gear/dropFrequency";
import rawSupplement from "./instanceSupplement.json";
import equipment from "./dungeonEquipment.json";
import { InstanceLootTable, type LootItem } from "./InstanceLootTable";

const supplement = rawSupplement as Record<string, { loot: LootItem[]; source: string }>;
type Match = Pick<LootItem, "boss" | "id" | "specs" | "bis"> & { dropper?: Record<Lang,string>; npcId?: number | null; encounterId?: number };
const matches: Record<string, Match[]> = equipment;
type Extra = { lootWindows?: number; percent: number; url: string; source?: string; section?: number; rare?: boolean; seen?: number; trials?: number };
const supplemental: Record<string, Record<string, Extra>> = extraRates;
function sampleUrl(extra: Extra) {
  if (extra.source === "ahledger") return "https://ahledger.com/wow-forever/npcs/" + extra.url;
  if (extra.source === "foreverdb") return "https://foreverdb.net/dungeon/" + extra.url;
  if (extra.source === "neverff") return "https://www.neverff.com/wow-forever/dungeons/" + extra.url + "#boss-" + extra.section;
  return "https://azeroth.wiki/forever/" + (extra.source ?? "creatures") + "/" + extra.url;
}
export const hasInstanceLoot = (slug: string) => Boolean(supplement[slug]?.loot.length);

function dungeonDrops(slug: string): LootItem[] {
  return (supplement[slug]?.loot ?? []).map(raw => {
    const meta = matches[slug]?.find(m => m.id === raw.id && m.boss === raw.boss);
    const src = { location: slug, zone: slug, boss: raw.boss, npcId: meta?.npcId ?? null,
      encounterId: meta?.encounterId, evidence: supplement[slug].source };
    const rate = src.npcId || src.encounterId
      ? frequency(foreverDropRates([{ slot: String(raw.slot), item: raw, sources: [src] }]), src, raw) : undefined;
    const extra = supplemental[slug]?.[raw.boss + "/" + raw.id];
    return { ...raw, dropper: meta?.dropper, specs: meta?.specs, bis: meta?.bis, rate: rate ? { percent: rate.percent, href: rate.href, rare: rate.rare, trials: "kills" in rate ? rate.kills : undefined, seen: "seen" in rate && typeof rate.seen === "number" ? rate.seen : undefined } :
      extra ? { percent: extra.percent, rare: extra.rare, href: sampleUrl(extra),
        seen: extra.seen, trials: extra.trials, lootWindows: extra.lootWindows } : observedDrop(slug, raw.boss, raw.id) ?? collectorSample(slug, raw.boss, raw.id) ?? chestSample(slug, raw.boss, raw.id),
      name: { ...raw.name, ru: itemNames[String(raw.id) as keyof typeof itemNames] ?? raw.name.ru } };
  });
}

export async function guideItems(slug: string, lang: Lang): Promise<LootItem[]> {
  const loot = dungeonDrops(slug);
  return Promise.all(loot.map(async item => {
    const record = await foreverRecord("item", item.id).catch(() => null);
    return record ? { ...item, record: { ...withRussianEffects(record), name: item.name, relations: [] }, quality: record.quality,
      url: foreverRecordPath("item", item.id, lang), external: false } : { ...item, external: true };
  }));
}

export function InstanceLoot({ slug, lang, items }: { slug: string; lang: Lang; items: LootItem[] }) {
  return <InstanceLootTable key={slug} slug={slug} items={items} lang={lang} />;
}
