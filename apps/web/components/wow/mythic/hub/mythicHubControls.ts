import type { CSSProperties } from "react";
import type { DungeonSlug } from "@/lib/data/wow/mythic/dungeonRoutes";
import { dungeonArtDirections } from "@/lib/wow/dungeonArtDirection";

/** The dungeon's accent; every dungeon wears the same flat shapes. */
export function mythicHubControlLayout(slug: DungeonSlug): CSSProperties {
  const accent = dungeonArtDirections[slug].accent;
  return { "--material-accent": accent, "--hub-card-accent": accent } as CSSProperties;
}
export const mythicHubButtonLayout = mythicHubControlLayout;
