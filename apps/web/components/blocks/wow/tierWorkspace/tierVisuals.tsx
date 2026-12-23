/** Spec and tier colours shared by the tier board, the list and the comparison of /tier-lists. */
import type { CSSProperties } from "react";
import { dungeonArtDirections } from "@/lib/wow/dungeonArtDirection";
import { classColors } from "@/lib/atlas/dataPalette";

/** Tier → a dungeon whose accent colours the tier badge and row: ruby S, gold A, green B, teal C, violet D. */
const TIER_DUNGEONS: Record<string, keyof typeof dungeonArtDirections> = { s: "ruby-life-pools", a: "kings-rest", b: "altar-of-fangs", c: "den-of-nalorakk", d: "voidscar-arena" };

/** The game's class colour — used only on spec identity (icon frame, spec and class name, sim bar). */
export function classStyle(slug: string) { return { "--class-color": classColors[slug as keyof typeof classColors] ?? "var(--atlas-text-muted)" } as CSSProperties; }
export function tierClass(tier: string) {
  const letter = tier.charAt(0).toLowerCase();
  return ["s", "a", "b", "c", "d", "f"].includes(letter) ? letter : "b";
}
/** F has no dungeon of its own: it wears the muted text tone, the bottom of the scale. */
export function tierStyle(tier: string) {
  const dungeon = TIER_DUNGEONS[tierClass(tier)];
  return { "--tier-accent": dungeon ? dungeonArtDirections[dungeon].accent : "var(--atlas-text-muted)" } as CSSProperties;
}
