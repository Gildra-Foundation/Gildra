import type { CSSProperties } from "react";
import type { DungeonSlug } from "@/lib/data/wow/mythic/dungeonRoutes";
import { dungeonArtDirections } from "@/lib/wow/dungeonArtDirection";
import { raidCardThemes } from "@/components/wow/raid/raidCardThemes";
import type { RaidHubSlug } from "@/components/wow/raid/raidHubData";
import { isSectionKit, sectionKitAccent, type SectionKit } from "./sectionKits";

/**
 * A "kit" is the accent of a dungeon, a raid or a section. Every surface has the same flat shape
 * (@gildra/atlas-ui/AtlasMaterial.module.css); the kit only tints its line and highlights.
 */
export type MaterialKit = DungeonSlug;
export type RaidMaterialKit = RaidHubSlug;
export type { SectionKit };
export type AnyMaterialKit = MaterialKit | RaidMaterialKit | SectionKit;
export type MaterialIconKit = MaterialKit | SectionKit;
export type FramedMaterialKit = AnyMaterialKit;

const isRaidKit = (kit: string): kit is RaidHubSlug => kit in raidCardThemes;
const accentOf = (kit: AnyMaterialKit) => (isSectionKit(kit) ? sectionKitAccent(kit) : isRaidKit(kit) ? raidCardThemes[kit].accent : dungeonArtDirections[kit].accent);

/** The panel's accent. */
export function materialPlaqueStyle(kit: AnyMaterialKit): CSSProperties {
  return { "--material-accent": accentOf(kit) } as CSSProperties;
}

/** The button's accent. */
export const materialButtonStyle = materialPlaqueStyle;

/** Size of a game icon in the shared rounded square; the kit does not change it. */
export function materialIconFrameStyle(_kit: MaterialIconKit, size = 44): CSSProperties {
  return { "--material-icon-size": `${size}px` } as CSSProperties;
}
