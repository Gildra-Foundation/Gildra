import { foreverClasses, classTrees as trees, type ClassSlug } from "@/lib/data/wow/foreverRoster";
import dungeonGear from "../dungeonGear.json";
import gear from "./gear.json";

export type RaidFilter = { player: ClassSlug | ""; spec: string };
export const allGear: RaidFilter = { player: "", spec: "" };
const index: Record<string, { classes: number[]; stats: number[]; general?: boolean }> = { ...dungeonGear, ...gear };
const ids = Object.fromEntries(foreverClasses.map(c => [c.slug, c.id]));

// Positive permanent stats from WoWSims Forever common.proto. This is a shortlist,
// not a DPS score. The class-only view retains gear whose value is entirely in procs.
const physical = [0, 1, 14, 20, 21];
const caster = [3, 5, 12];
const healer = [4, 13, 31];
const tank = [22, 23, 24, 25, 26, 28];
const ranged = [1, 15, 20];
const priorities: Record<ClassSlug, Record<string, number[]>> = {
  warrior: { arms: physical, fury: physical, protection: tank },
  paladin: { holy: healer, protection: [...tank, 9], retribution: [...physical, 9] },
  hunter: { "beast-mastery": ranged, marksmanship: ranged, survival: [...ranged, 14, 21] },
  rogue: { assassination: physical, combat: physical, subtlety: physical },
  priest: { discipline: [...healer, 3], holy: healer, shadow: [...caster, 11] },
  shaman: { elemental: [...caster, 10], enhancement: physical, restoration: healer },
  mage: { arcane: [...caster, 6], fire: [...caster, 7], frost: [...caster, 8] },
  warlock: { affliction: [...caster, 11], demonology: [...caster, 7, 11], destruction: [...caster, 7, 11] },
  druid: { balance: [...caster, 6, 10], "feral-combat": [...physical, 16, 22, 25, 28], restoration: healer },
};
export function raidSpecs(player: RaidFilter["player"]) {
  return player ? trees[player] : [];
}
export function matchesGear(id: number, { player, spec }: RaidFilter) {
  if (!player) return true;
  const item = index[id];
  if (!item?.classes.includes(ids[player])) return false;
  return !spec || item.general === true || item.stats.some(stat => priorities[player][spec]?.includes(stat));
}

export function selectedGear(params: URLSearchParams): RaidFilter {
  const player = foreverClasses.find(row => row.slug === params.get("player"))?.slug ?? "";
  const spec = raidSpecs(player).find(row => row.slug === params.get("spec"))?.slug ?? "";
  return { player, spec };
}
