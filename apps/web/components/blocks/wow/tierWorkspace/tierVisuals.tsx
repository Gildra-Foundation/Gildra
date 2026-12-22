/** Spec and tier colours shared by the tier board, the list and the comparison of /tier-lists. */
import type { CSSProperties } from "react";
import { dungeonArtDirections } from "@/lib/wow/dungeonArtDirection";
import { classColors } from "@/lib/atlas/dataPalette";
import type { MaterialKit } from "@/components/wow/shared/materialAtlas";

/** Tier → a dungeon kit whose accent colours the tier badge and row: ruby S, gold A, green B, teal C, violet D. */
const TIER_KITS: Record<string, MaterialKit> = { s: "ruby-life-pools", a: "kings-rest", b: "altar-of-fangs", c: "den-of-nalorakk", d: "voidscar-arena" };

/** The game's class colour — used only on spec identity (icon frame, spec and class name, sim bar). */
export function classStyle(slug: string) { return { "--class-color": classColors[slug as keyof typeof classColors] ?? "var(--atlas-text-muted)" } as CSSProperties; }
export function tierClass(tier: string) {
  const letter = tier.charAt(0).toLowerCase();
  return ["s", "a", "b", "c", "d", "f"].includes(letter) ? letter : "b";
}
/** F has no kit of its own: it wears the muted text tone, the bottom of the scale. */
export function tierStyle(tier: string) {
  const kit = TIER_KITS[tierClass(tier)];
  return { "--tier-accent": kit ? dungeonArtDirections[kit].accent : "var(--atlas-text-muted)" } as CSSProperties;
}
