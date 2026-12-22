import foreverPanels from "../../../public/assets/wow/slim/forever/controls/panels/manifest.json";
import foreverFrames from "../../../public/assets/wow/slim/forever/controls/frames/manifest.json";
import type { CSSProperties } from "react";
import libraryPanels from "../../../public/assets/wow/slim/library/controls/panels/manifest.json";
import libraryFrames from "../../../public/assets/wow/slim/library/controls/frames/manifest.json";
import charactersFrames from "../../../public/assets/wow/slim/characters/controls/frames/manifest.json";

import arcanaPanels from "../../../public/assets/wow/home/arcana/panels.json";

/** Painted kits of the classic pages: the home page (arcana), the professions (library) and the Forever hub. */
export type SectionKit = "forever" | "arcana" | "library";

type Control = { path: string; width: number; height: number; slices: readonly number[]; railInset?: number };
type Frame = { path: string; width: number; height: number; window: { bounds: { left: number; top: number; right: number; bottom: number }; clip: string } };
const one = <T,>(manifest: unknown): T => Object.values((manifest as { entries: Record<string, T> }).entries)[0];
const skill = (manifest: unknown): Frame => Object.values((manifest as { entries: { skills: Record<string, Frame> } }).entries.skills)[0];

const kits: Record<SectionKit, { panel: Control; frame: Frame; accent: string }> = {
  forever: { panel: one(foreverPanels), frame: skill(foreverFrames), accent: "#9cc0a0" },
  arcana: { panel: one(arcanaPanels), frame: skill(charactersFrames), accent: "#b4a3e2" },
  library: { panel: one(libraryPanels), frame: skill(libraryFrames), accent: "#c8a46a" },
};


const px = (value: number) => `${value.toFixed(2)}px`;
const widths = (values: readonly number[], scale: number) => values.map((value) => px(value * scale)).join(" ");
const pct = (value: number) => `${(value * 100).toFixed(4)}%`;

/** The painted nine-slice panel of the kit and its accent. */
export function materialPlaqueStyle(kit: SectionKit): CSSProperties {
  const panel = kits[kit].panel;
  const scale = .18, mobileScale = .14;
  return {
    "--material-accent": kits[kit].accent,
    "--mythic-panel-image": `url("${panel.path}")`,
    "--mythic-panel-slice": panel.slices.join(" "),
    "--mythic-panel-width": widths(panel.slices, scale),
    "--mythic-panel-width-mobile": widths(panel.slices, mobileScale),
    "--mythic-panel-rail-inset": px((panel.railInset ?? 0) * scale),
    "--mythic-panel-rail-inset-mobile": px((panel.railInset ?? 0) * mobileScale),
  } as CSSProperties;
}

/** The kit's square icon frame, clipped to its measured window */
export function materialIconFrameStyle(kit: SectionKit, size = 52): CSSProperties {
  const frame = kits[kit].frame;
  const { left, top, right, bottom } = frame.window.bounds;
  return {
    "--material-icon-size": `${size}px`,
    "--material-frame-image": `url("${frame.path}")`,
    "--material-frame-top": pct(top / frame.height), "--material-frame-left": pct(left / frame.width),
    "--material-frame-right": pct(1 - right / frame.width), "--material-frame-bottom": pct(1 - bottom / frame.height),
    "--material-frame-clip": frame.window.clip,
  } as CSSProperties;
}
