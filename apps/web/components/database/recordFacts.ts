import type { CatalogRecord } from "@/lib/api/client";
import type { Lang } from "@/lib/i18n";
import { tooltipContentCopy } from "./tooltipContentCopy";
import { inventoryTypeLabel, subclassLabel } from "./tooltipNames";
import { formatDuration, formatMoney, formatPower, itemClassNames } from "./tooltipText";

type RecordFact = { key: string; label: string; value: string };

/**
 * The few game facts of a record a player compares at a glance, read from its
 * tooltip blocks (the record endpoint has no typed fields): item level, level,
 * slot, armour or weapon type, classes and sell price for items; cast time,
 * range, cooldown, duration and cost for spells. Missing facts are left out.
 */
export function recordFacts(entity: CatalogRecord, lang: Lang): RecordFact[] {
  const copy = tooltipContentCopy[lang];
  const blocks = entity.tooltip?.blocks ?? [];
  const block = (type: string) => blocks.find((entry) => String(entry.type ?? "") === type);
  const positive = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value > 0;
  const facts: RecordFact[] = [];
  const add = (key: string, label: string, value: string | undefined) => { if (value) facts.push({ key, label, value }); };
  const level = block("item_level");
  if (positive(level?.value)) add("itemLevel", copy.factItemLevel, String(level!.value));
  const required = block("required_level");
  if (positive(required?.value)) add("requiredLevel", copy.factRequiredLevel, String(required!.value));
  const slot = block("slot");
  if (slot && Number(slot.code) > 0) add("slot", copy.factSlot, inventoryTypeLabel(Number(slot.code), lang));
  const subclass = block("subclass");
  if (subclass) add("subclass", copy.factType, subclassLabel(Number(subclass.class_id), Number(subclass.subclass_id), lang));
  const requirements = block("item_requirements");
  if (requirements) add("classes", copy.classes, itemClassNames(requirements, lang).join(", "));
  const stack = block("stack_limit");
  if (Number(stack?.value) > 1) add("stack", copy.maximumStack, String(stack!.value));
  const price = block("price");
  if (Number(price?.sell) > 0) add("sell", copy.factSellPrice, formatMoney(Number(price!.sell), lang));
  const cast = block("cast_time");
  if (cast) add("cast", copy.factCast, Number(cast.milliseconds) > 0 ? formatDuration(Number(cast.milliseconds), lang) : copy.instant);
  const range = block("range");
  if (Number(range?.yards) > 0) add("range", copy.factRange, `${String(range!.yards)} ${copy.yd}`);
  const cooldown = block("cooldown");
  if (Number(cooldown?.milliseconds) > 0) add("cooldown", copy.cooldown, formatDuration(Number(cooldown!.milliseconds), lang));
  const duration = block("duration");
  if (Number(duration?.milliseconds) > 0) add("duration", copy.duration, formatDuration(Number(duration!.milliseconds), lang));
  const power = block("power");
  if (power && (Number(power.amount) > 0 || Number(power.percent) > 0)) add("power", copy.factCost, formatPower(power, lang));
  return facts;
}
