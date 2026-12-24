import type { AtlasMap } from "@/lib/wow/worldMap/bundle";
import { decorBoxes, labelBoxes } from "@/lib/wow/worldMap/painted";
import { areaOfBox, clipBox, intersects, placeBox, scaleBox, type Box } from "./camera";
import type { MapView } from "./mapView";
import type { DrawnMap } from "./types";

/** The words and ornaments the game painted into its pictures: where they give way, and which are left on screen. */

/** The ground drawn over a painted word, where the data has it (`box` in atlas space). */
export type Patch = { url: string; box: Box };

/** The biggest boxes, as many as the shader takes: when there are more, the small ones go. */
const biggest = (boxes: Box[], limit: number) => boxes.sort((a, b) => areaOfBox(b) - areaOfBox(a)).slice(0, limit);

/** Every painted word of a drawn map with its banner (device px). */
export function wordsOf(view: MapView, { map }: DrawnMap, limit: number): Box[] {
  const out: Box[] = [];
  for (const label of map.art ? labelBoxes(map.art) : []) {
    const box = view.screenBox(placeBox(map.frame, label.plaque ?? label.box));
    if (!view.offStage(box)) out.push(scaleBox(box, view.dpr));
  }
  return biggest(out, limit);
}

/**
 * Where a map drawn with the one in view gives way: every painted word of it goes with its banner (only the map in
 * view is named) — under the ground the data has for that spot (a patch), else through a hole — and its decor near
 * the place in view. Holes in device px.
 */
export function givesWay(view: MapView, { map }: DrawnMap, focus: AtlasMap, limit: number): { holes: Box[]; patches: Patch[] } {
  const holes: Box[] = [], patches: Patch[] = [];
  if (!map.art) return { holes, patches };
  const add = (atlas: Box) => {
    const box = view.screenBox(atlas);
    if (!view.offStage(box)) holes.push(scaleBox(box, view.dpr));
  };
  for (const label of labelBoxes(map.art)) {
    const box = placeBox(map.frame, label.plaque ?? label.box);
    if (label.patch) patches.push({ url: label.patch, box });
    else add(box);
  }
  const near = placeBox(focus.frame, [-0.15, -0.15, 1.15, 1.15]);
  for (const decor of decorBoxes(map.art)) {
    if (decor.for !== undefined && decor.for !== focus.id) continue;
    const box = placeBox(map.frame, decor.box);
    if (intersects(box, near)) add(box);
  }
  return { holes: biggest(holes, limit), patches };
}

/**
 * Painted words of a map other than the one in view still on screen — not covered by their patch (`loaded`), nor
 * among the holes the shader takes (the biggest words first). For the checks: must be 0.
 */
export function lettersLeft(view: MapView, entry: DrawnMap, limit: number, loaded: (url: string) => boolean) {
  const { map, role } = entry;
  if (!map.art || role === "focus" || entry.alpha < 0.05 || (role === "ancestor" && (entry.tone ?? 0) >= 0.999)) return 0;
  const stage: Box = [0, 0, view.width, view.height];
  let bare = 0;
  for (const label of labelBoxes(map.art)) {
    const seen = clipBox(view.screenBox(placeBox(map.frame, label.plaque ?? label.box)), entry.clip);
    if (seen[2] <= seen[0] || seen[3] <= seen[1] || !intersects(seen, stage)) continue;
    if (!label.patch || !loaded(label.patch)) bare += 1;
  }
  return Math.max(0, bare - limit);
}
