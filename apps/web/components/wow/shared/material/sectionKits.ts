/** Accents of the sections that are neither a dungeon nor a raid. */
export type SectionKit = "forever" | "arcana" | "library" | "talents" | "characters" | "tier-lists" | "auction";

const accents: Record<SectionKit, string> = {
  forever: "#9cc0a0",
  arcana: "#b4a3e2",
  library: "#c8a46a",
  talents: "#b49ad8",
  characters: "#9fb6d6",
  "tier-lists": "#cf9a6a",
  auction: "#d0995a",
};

export const sectionKitNames = Object.keys(accents) as SectionKit[];
export const isSectionKit = (kit: string): kit is SectionKit => kit in accents;
export const sectionKitAccent = (kit: SectionKit) => accents[kit];
