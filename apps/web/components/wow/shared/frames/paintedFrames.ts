import type { CSSProperties } from "react";
import forever from "./foreverFrames.json";
import painted from "./paintedFrames.json";
import plates from "./plates.json";

/**
 * The painted picture frames of the raids, the Mythic+ dungeons and the Forever instances.
 * `picture` is a whole 3:2 painting with a measured opening: it only ever scales as one piece.
 * `rail` is a nine-slice frame: its corners keep their shape and only the straight rails grow.
 */
export type PaintedFrameKit =
  | { kind: "picture"; src: string; style: CSSProperties }
  | { kind: "rail"; style: CSSProperties };

type Picture = { src: string; window: readonly number[]; clip: string };

/**
 * March on Quel'Danas wears the blood elf kit of Murder Row: slim gold blades and a ruby on dark crimson.
 * Its own phoenix frame was as bright as the night painting inside it and hid a third of it.
 */
const worn: Record<string, string> = { "march-on-queldanas": "murder-row" };

/** Frame of a Midnight raid or Mythic+ dungeon by its slug. */
export function instanceFrame(slug: string): PaintedFrameKit | undefined {
  const frame = (painted as Record<string, Picture>)[worn[slug] ?? slug];
  if (!frame) return;
  return { kind: "picture", src: frame.src, style: { "--frame-window": frame.window.map((side) => `${side}%`).join(" "), "--frame-clip": `polygon(${frame.clip})` } as CSSProperties };
}

/** Forever raids wear the frame of the dungeon closest in spirit. */
const foreverRaidFrames: Record<string, string> = { "barrow-deeps": "blackfathom-deeps", "hyjal-summit": "dire-maul", "onyxias-lair": "ragefire-chasm" };

/** Frame of a Forever dungeon or raid; `rail` is the thickness of its widest side in pixels. */
export function foreverFrame(slug: string, rail = 16): PaintedFrameKit | undefined {
  const art = foreverRaidFrames[slug] ?? slug;
  const frame = (forever as Record<string, { w: number; h: number; bands: number[] }>)[art];
  if (!frame) return;
  // Cut past the corner fittings, so a stretched rail never touches them.
  const x = Math.floor(frame.w * .4), y = Math.floor(frame.h * .46), scale = rail / Math.max(...frame.bands);
  const px = (value: number) => `${(value * scale).toFixed(2)}px`;
  return { kind: "rail", style: {
    "--frame-image": `url("/images/wow/forever/map-frames/${art}.webp")`,
    "--frame-slice": `${y} ${x}`,
    "--frame-border": `${px(y)} ${px(x)}`,
    "--frame-window": frame.bands.map(px).join(" "),
  } as CSSProperties };
}

type Plate = { src: string; slice: number[]; rail: number[]; carved?: boolean };

/**
 * The thin painted plate of a kit: `plate` (with its material) under a key block, `rim` (rails only) over a map or
 * a scene. Both classes read these variables. One plate or rim per block, never one inside another.
 * Carved rails repeat their pattern; plain ones stretch without a seam.
 */
export function plateStyle(kit: string, scale = .14): CSSProperties | undefined {
  const plate = (plates as Record<string, Plate>)[worn[kit] ?? kit];
  if (!plate) return;
  const sides = ["top", "right", "bottom", "left"] as const;
  return {
    "--plate-image": `url("${plate.src}")`, "--plate-slice": plate.slice.join(" "), "--plate-repeat": plate.carved ? "round" : "stretch",
    ...Object.fromEntries(sides.flatMap((side, index) => [
      [`--plate-${side}`, `${(plate.slice[index] * scale).toFixed(2)}px`],
      [`--plate-rail-${side}`, `${(plate.rail[index] * scale).toFixed(2)}px`],
    ])),
  } as CSSProperties;
}
