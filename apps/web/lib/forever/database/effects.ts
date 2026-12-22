import "server-only";
import russian from "@/data/wow/forever/item-effects-ru.json";
import type { ForeverRecord } from "./contract";

/** English effect line → the Russian text of the spell behind it. Built by scripts/build-forever-item-effects.mjs. */
const lines: Readonly<Record<string, string>> = russian;

/** An item with the Russian lines of its effects beside the English ones. */
export function withRussianEffects(record: ForeverRecord): ForeverRecord {
  return record.effects?.length ? { ...record, effectsRu: record.effects.map(line => Object.hasOwn(lines, line) ? lines[line] : null) } : record;
}
