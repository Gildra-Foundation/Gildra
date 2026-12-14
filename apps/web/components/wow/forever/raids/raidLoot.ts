import { pickerRecord } from "@/lib/forever/database/picker";
import { foreverDropRates } from "@/lib/data/wow/foreverDropRates";
import { frequency } from "@/lib/wow/gear/dropFrequency";
import media from "@/data/wow/forever/picker-media.json";
import type { LootItem } from "../InstanceLootTable";
import type { RaidId } from "./raidInfo";
import { tactics } from "./tactics";
import drops from "./drops.json";

export async function raidLoot(slug: RaidId): Promise<LootItem[]> {
  const rows = drops[slug].flatMap(({ boss, npcId, encounterId, items }) => {
    const source = { location: slug, zone: slug, boss, npcId, encounterId: encounterId ?? undefined, evidence: "raid-proof" };
    return items.map(item => ({ item, source }));
  });
  const book = foreverDropRates(rows.map(({ item, source }) => ({ item, sources: [source], slot: String(item.slot) })));
  return Promise.all(rows.map(async ({ item, source }) => {
    const { id, slot } = item;
    const { boss } = source;
    const [en, icon, quality, itemLevel, level] = media.extra[String(id) as keyof typeof media.extra];
    if (typeof en !== "string" || typeof icon !== "string") throw new Error("Missing raid equipment " + id);
    const record = await pickerRecord(id);
    const rate = frequency(book, source, item);
    return {
      id, slot, boss, icon, name: { en, ru: record?.name.ru ?? en }, dropper: { en: boss, ru: tactics[boss].ru },
      quality: Number(quality), level: Number(level), itemLevel: Number(itemLevel), url: "",
      record: record ? { ...record, slotId: slot, relations: [] } : undefined,
      rate: rate && { percent: rate.percent, href: rate.href },
    };
  }));
}
