import type { ForeverQuery } from "@/lib/forever/database/server";

/** Preserve the context of a filtered list, including a relation opened from a record. */
export function correctedLevelRange(query: ForeverQuery) {
  const { minLevel, maxLevel } = query;
  if (!minLevel || !maxLevel || !/^\d{1,3}$/.test(minLevel) || !/^\d{1,3}$/.test(maxLevel) || Number(minLevel) <= Number(maxLevel)) return;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value && key !== "page") params.set(key, value);
  }
  params.set("minLevel", maxLevel);
  params.set("maxLevel", minLevel);
  return params.toString();
}
