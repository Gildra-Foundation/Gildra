import type { CSSProperties } from "react";
import type { RaidHubSlug } from "./raidHubData";
import { raidCardThemes } from "./raidCardThemes";

/** The raid's accent; every raid wears the same flat shapes. */
export function raidHubControlLayout(slug: RaidHubSlug): CSSProperties {
  const accent = raidCardThemes[slug].accent;
  return { "--material-accent": accent, "--raid-card-accent": accent } as CSSProperties;
}
