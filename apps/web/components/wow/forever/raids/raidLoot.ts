import { disputedDrop } from "../lootSource";
import { observedDrop } from "../observedDrops";
import extra from "./supplementalRates.json";
import { pickerRecord } from "@/lib/forever/database/picker";
import { foreverDropRates } from "@/lib/data/wow/foreverDropRates";
import { frequency } from "@/lib/wow/gear/dropFrequency";
import type { LootItem } from "../InstanceLootTable";
import type { RaidId } from "./raidInfo";
import { tactics } from "./tactics";
import chaseItems from "./chaseItems.json";
import drops from "./drops.json";
import itemRu from "./itemRu.json";

const chase: Readonly<Record<string, number>> = chaseItems;
const published: Record<string, Record<string, {percent: number; href: string}>> = extra;

export async function raidLoot(slug: RaidId): Promise<LootItem[]> {
  const rows = drops[slug].flatMap(({ boss, npcId, encounterId, items }) => {
    const source = { location: slug, zone: slug, boss, npcId, encounterId: encounterId ?? undefined, evidence: "raid-proof" };
    return items.map(item => ({ item, source }));
  });
  const book = foreverDropRates(rows.map(({ item, source }) => ({ item, sources: [source], slot: String(item.slot) })));
  return Promise.all(rows.map(async ({ item, source }) => {
    const { id, slot } = item;
    const { boss } = source;
    const record = await pickerRecord(id);
    if (!record?.localIcon) throw new Error("Missing raid equipment " + id);
    const { name: { en }, localIcon: icon, quality, level: itemLevel, requiredLevel: level } = record;
    const name = { en, ru: record.name.ru ?? itemRu[String(id) as keyof typeof itemRu] ?? en };
    const rate = frequency(book, source, item);
    return {
      id, slot, boss, icon, name, disputed: disputedDrop(slug, boss, id), chase: chase[boss] === id, dropper: { en: boss, ru: tactics[boss].ru },
      quality: Number(quality), level: Number(level), itemLevel: Number(itemLevel), url: "",
      record: { ...record, name, slotId: slot, relations: [] },
      rate: rate ? { percent: rate.percent, href: rate.href, rare: rate.rare, trials: "kills" in rate ? rate.kills : undefined, seen: "seen" in rate && typeof rate.seen === "number" ? rate.seen : undefined } : published[boss]?.[id] ?? observedDrop(slug, boss, id),
    };
  }));
}
