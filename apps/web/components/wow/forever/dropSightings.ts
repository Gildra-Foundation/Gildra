// Data from ForeverDB.net. See collectorSources.md for NPC IDs and source snapshots.
// Counts of drops only. These feeds give no denominator for the listed pairs.
const sightings: Record<string, Record<string, number>> = {
  "ragefire-chasm": { "Searing Blade Warlock/14722": 1 },
  "the-deadmines": { "Defias Strip Miner/3184": 2 },
  "shadowfang-keep": { "Wolf Master Nandos/3212": 4 },
  "blackfathom-deeps": { "Aku'mai Snapjaw/1454": 2, "Twilight Loreseeker/14182": 2 },
  gnomeregan: { "Mechano-Flamewalker/5214": 2 },
  "city-of-dalaran": { "Arcane Manaling/3045": 2, "Seeking Remnant/4711": 3, "Seeking Remnant/9841": 6, "Fallen Mage/15934": 2 },
  "hall-of-thanes": { "Dark Iron Looter/3205": 2 },
};

export function dropSightings(slug: string, boss: string, item: number): number | undefined {
  return sightings[slug]?.[boss + "/" + item];
}
