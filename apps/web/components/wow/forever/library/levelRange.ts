import { filterNumber } from "@/lib/forever/filterNumber";
import type { ForeverQuery } from "@/lib/forever/database/server";

/** Preserve the context of a filtered list, including a relation opened from a record. */
export function correctedLevelRange(query: ForeverQuery) {
  const minLevel = filterNumber(query.minLevel);
  const maxLevel = filterNumber(query.maxLevel);
  if (minLevel === undefined || maxLevel === undefined || minLevel <= maxLevel) return;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value && key !== "page") params.set(key, value);
  }
  params.set("minLevel", String(maxLevel));
  params.set("maxLevel", String(minLevel));
  return params.toString();
}
