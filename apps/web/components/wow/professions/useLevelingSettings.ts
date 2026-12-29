import { useMemo } from "react";
import { useStored } from "@/lib/client/stored";
import { DEFAULT_ROUTE_SOURCES } from "@/lib/wow/professions/leveling";
import type { RecipeSource } from "@/lib/wow/professions/types";

function settings(raw: string | null) {
  const defaults = { from: 1, sources: DEFAULT_ROUTE_SOURCES, have: {} as Record<number, number> };
  if (!raw) return defaults;
  try {
    const value = JSON.parse(raw);
    const have: Record<number, number> = {};
    for (const [item, amount] of Object.entries(value.have ?? {})) {
      if (/^[1-9]\d*$/.test(item) && typeof amount === "number" && Number.isSafeInteger(amount) && amount > 0) have[Number(item)] = amount;
    }
    return {
      from: Number.isSafeInteger(value.from) ? Number(value.from) : 1,
      sources: Array.isArray(value.sources) ? value.sources as RecipeSource[] : defaults.sources,
      have,
    };
  } catch { return defaults; }
}

/** Prices and translations change between pages. The character's settings stay in this tab. */
export function useLevelingSettings(slug: string, maxSkill: number, available: RecipeSource[]) {
  const [saved, write] = useStored(`gildra:leveling:${slug}`, settings, "session");
  const from = Math.min(maxSkill - 1, Math.max(1, saved.from));
  const sources = useMemo(() => available.filter(source => saved.sources.includes(source)), [available, saved]);
  const have = saved.have;
  const save = (next: Partial<typeof saved>) => write(JSON.stringify({ from, sources, have, ...next }));
  return {
    from, sources, have,
    setFrom: (value: number) => save({ from: value }),
    setSources: (value: RecipeSource[]) => save({ sources: value }),
    setHave: (item: number, value: number) => save({ have: { ...have, [item]: value } }),
  };
}
