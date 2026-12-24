import type { AtlasMap } from "@/lib/wow/worldMap/bundle";
import { scaleBox, type Box } from "./camera";
import type { DrawParams } from "./gl";
import { blurGroups, blurKey, blurRadiusCss, featherInsetOf, featherOf } from "./lod";
import type { DrawnList, DrawnMap } from "./types";

export type Exclude = NonNullable<DrawParams["exclude"]>;

/** Pure rules of how a frame is put together (unit-tested). */

/**
 * The passes of a frame: blurred runs split where ancestors (backdrops) meet the maps over them (neighbours
 * must never go under a backdrop in a shared layer), and runs of sharp neighbours (or of the children of the
 * map in view) gathered into one flat layer.
 */
export function layerGroups(groups: Array<{ from: number; to: number; blur: number }>, list: DrawnMap[]) {
  const out: Array<{ from: number; to: number; blur: number; flat?: boolean }> = [];
  const back = (i: number) => list[i].role === "ancestor";
  for (const group of groups) {
    if (group.blur > 0) {
      let from = group.from;
      for (let i = group.from + 1; i <= group.to + 1; i++) {
        if (i <= group.to && back(i) === back(from)) continue;
        out.push({ from, to: i - 1, blur: group.blur });
        from = i;
      }
      continue;
    }
    const last = out[out.length - 1];
    const role = list[group.from].role;
    const beside = (role === "neighbour" || role === "child") && group.from === group.to;
    if (beside && last?.flat && last.to === group.from - 1 && list[last.from].role === role) last.to = group.to;
    else out.push(beside ? { ...group, flat: true } : { ...group });
  }
  for (const group of out) if (group.flat && group.to === group.from) delete group.flat;
  return out;
}

/**
 * What says two maps show one place: the same name (the old Silvermoon beside Midnight's), or the data's
 * own link (`samePlace`: a phase or another picture of that place's main map).
 */
export const placeKeys = (map: AtlasMap | undefined): string[] =>
  !map || map.depth === 0 ? [] : [`n:${map.name}`, `v:${map.samePlace === undefined ? map.id : Math.min(map.id, map.samePlace)}`];

const ORDER = { ancestor: 0, neighbour: 1, focus: 2, child: 3, inside: 4 } as const;
const orderOf = ({ role = "focus" }: DrawnMap) => ORDER[role];
/**
 * The order of the draws: the backdrops (ancestors, the outer first), then the neighbours, then the map in
 * view and what lies in it — nothing around it is drawn over it.
 */
export const drawOrder = (list: DrawnMap[]) =>
  [...list].sort((a, b) => orderOf(a) - orderOf(b) || (a.role === "ancestor" ? a.map.depth - b.map.depth : 0));

/**
 * Blur keys of the draws. A backdrop is a wash already (no pass). The neighbours share one pass (one layer,
 * each under the ones before it: never one over another), at their middle blur.
 */
export function blurKeys(list: DrawnMap[]) {
  const keys = list.map((entry) => (entry.role === "ancestor" && (entry.tone ?? 0) >= 0.999 ? 0 : blurKey(blurRadiusCss(entry.blur, entry.upscale))));
  for (const role of ["neighbour", "child"] as const) {
    const near = keys.filter((_, i) => list[i].role === role).sort((a, b) => a - b);
    if (near.length < 2) continue;
    const middle = near[Math.floor(near.length / 2)];
    list.forEach((entry, i) => { if (entry.role === role) keys[i] = middle; });
  }
  return keys;
}

/** The rectangle of the map in view (device px) and its soft edge as it is drawn, for the maps around to give way there. */
function excludeOf({ map, screen, clip, tone = 0 }: DrawnMap, dpr: number): Exclude {
  const w = (screen[2] - screen[0]) * dpr, h = (screen[3] - screen[1]) * dpr;
  return { rect: scaleBox(clip, dpr), edge: map.depth === 0 ? [0, 1] : [featherInsetOf(w, h), featherOf(w, h, dpr)], strength: tone };
}
/** Where it is solid: its rectangle inside its soft edge. */
export const coreOf = ({ rect: [x0, y0, x1, y1], edge: [, e] }: Exclude): Box => [x0 + e, y0 + e, x1 - e, y1 - e];

/**
 * How the maps of a frame go on screen: in what order, in which passes, and the rectangle of the map in view
 * (`held`) the maps around it give way over.
 */
export function layOut(list: DrawnList, dpr: number) {
  const draws = drawOrder(list);
  const held = draws.find((entry) => entry.role === "focus");
  return { draws, held, passes: layerGroups(blurGroups(blurKeys(draws)), draws), exclude: held && (held.tone ?? 0) > 0.003 ? excludeOf(held, dpr) : null };
}
