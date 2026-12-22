import type { CSSProperties } from "react";
import type routes from "./map/routes.json";

/** An entity differs from another by its data, its one picture and this accent; the layout is the same for all of them. */
const accents = {
  "barrow-deeps": "#8edbff",
  "hyjal-summit": "#b2ed9a",
  "onyxias-lair": "#ff9958",
  "hall-of-thanes": "#72beff",
  "city-of-dalaran": "#d6a1ff",
  "ruins-of-lordaeron": "#8eb2e8",
  "excavation-site": "#ffb85b",
  "alcaz-prison": "#85c7d8",
  "blackmaw-hold": "#ffae60",
  "kroldok-stronghold": "#ff8c73",
  "shapers-terrace": "#81ead6",
  "the-drowned-city": "#69e4e6",
  "blackfathom-deeps": "#9f9bff",
  "sunken-temple": "#6fd5a0",
  "wailing-caverns": "#91e884",
  "blackrock-depths": "#ffb35a",
  "blackrock-spire": "#ff7868",
  "ragefire-chasm": "#ff793d",
  "the-deadmines": "#ffbe70",
  "dire-maul": "#acdf91",
  "gnomeregan": "#70dafa",
  "maraudon": "#e2a8ff",
  "razorfen-downs": "#65e8ea",
  "razorfen-kraul": "#e69863",
  "scarlet-monastery": "#ff8078",
  "scholomance": "#72e9b7",
  "shadowfang-keep": "#81b6e8",
  "stratholme": "#ff965b",
  "the-stockade": "#80aeff",
  "uldaman": "#7dd9ff",
  "zul-farrak": "#ffd178",
} satisfies Record<keyof typeof routes | import("./raids/raidInfo").RaidId, string>;

export const dungeonAccent = (slug: string): string | undefined => accents[slug as keyof typeof accents];

/** The accent of a dungeon or a raid as the theme tokens of its page. */
export function dungeonAccentStyle(slug: string): CSSProperties | undefined {
  const accent = dungeonAccent(slug);
  if (!accent) return;
  return {
    "--atlas-accent": accent,
    "--atlas-accent-strong": `color-mix(in srgb, ${accent} 66%, white)`,
    "--atlas-accent-wash": `color-mix(in srgb, ${accent} 12%, transparent)`,
    "--atlas-accent-wash-strong": `color-mix(in srgb, ${accent} 24%, transparent)`,
    "--material-accent": accent,
  } as CSSProperties;
}
