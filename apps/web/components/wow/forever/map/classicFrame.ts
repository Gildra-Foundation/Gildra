import type { CSSProperties } from "react";
import frames from "./classicFrames.json";

const raidFrames: Record<string, keyof typeof frames> = {
  "barrow-deeps": "blackfathom-deeps", "hyjal-summit": "dire-maul", "onyxias-lair": "ragefire-chasm",
};
export const frameArt = (slug: string) => raidFrames[slug] ?? slug;

// Insets follow the painted inner edges (top, right, bottom, left).
// Only stretch the straight middle of each rail, keeping corner fittings intact.
export function classicFrameStyle(slug: string, size: "map" | "card") {
  const art = frameArt(slug);
  const frame = frames[art as keyof typeof frames];
  if (!frame) return;
  const { w, h, bands } = frame;
  const x = Math.floor(w * .4), y = Math.floor(h * .46);
  const card = size === "card";
  const scale = card ? 12 / Math.max(...bands) : 42 / w;
  const length = (n: number) => (n * scale).toFixed(3) + (card ? "px" : "cqw");
  const [top, right, bottom, left] = bands.map(n => n * scale);
  return {
    "--map-frame": `url("/images/wow/forever/map-frames/${art}.webp")`,
    "--map-slice": `${y} ${x}`,
    "--dungeon-border": `${length(y)} ${length(x)}`,
    "--dungeon-window": bands.map(length).join(" "),
    ...(!card && {
      "--dungeon-ratio": 100 / ((100 - left - right) / 1.5 + top + bottom),
      "--crest-top": `${top - 5.3}cqw`,
    }),
  } as CSSProperties;
}
