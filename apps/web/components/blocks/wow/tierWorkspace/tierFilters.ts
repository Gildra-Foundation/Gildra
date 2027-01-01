import type { TierContext } from "@/lib/platform/games/intelligence";
import type { KeyRange } from "./tierCopy";
import type { TierMode } from "./tierSourceKeys";

export const KEY_RANGES: KeyRange[] = ["all", "high", "middle", "low"];
const RAID_LEVELS = ["raid_myth", "raid_hero", "raid_normal"];
export const contextKey = (context: TierContext) => `${context.selectionType}:${context.selectionId}:${context.addonKey}`;

/** Resolve both shared links and live edits against the available slices. */
export function tierFilters(contexts: TierContext[], mode: TierMode, lang: "en" | "ru", requested: string, level: string, key: string) {
  const available = contexts.filter((item) => item.activity === mode);
  const all = available.find((item) => item.selectionType === "all");
  const unique = new Map<string, TierContext>();
  for (const context of available) {
    // New encounters can keep the Russian name until the English journal catches up.
    if (context.selectionType === "all" || (lang === "en" && /[Ѐ-ӿ]/.test(context.selectionName))) continue;
    unique.set(contextKey(context), context);
  }
  const options = [...unique.values()].sort((a, b) => a.selectionName.localeCompare(b.selectionName, lang));
  const selected = unique.get(requested);
  const contextValue = selected ? requested : "all:all";
  const levels = mode === "raid" && selected ? [...new Set(available.flatMap((item) =>
    contextKey(item) === requested && item.difficulty ? [item.difficulty] : []))] : [];
  const raidDifficulties: string[] = levels.length ? levels : RAID_LEVELS;
  const difficulty = [level, "raid_hero"].find((value) => raidDifficulties.includes(value)) ?? raidDifficulties[0];
  const canChooseKey = mode === "mythic_plus" && Boolean(selected || all);
  const keyType = canChooseKey ? KEY_RANGES.find((range) => range === key) ?? "all" : "all";
  const queryContext = selected ?? (keyType !== "all" ? all : undefined);
  return { options, contextValue, queryContext, canChooseKey, keyType, raidDifficulties, difficulty };
}
