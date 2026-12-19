import type { BattleNetRegion } from "@/lib/wow/battleNetCharacters";

export function rosterUrl(regions: BattleNetRegion[], locale: "en" | "ru") {
  return `/api/wow/characters/roster?regions=${regions.join(",")}&locale=${locale}`;
}
