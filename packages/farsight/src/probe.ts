import { layOut } from "./compose";
import type { MapView } from "./mapView";
import type { MapRenderer } from "./gl";
import type { ScenePainter } from "./scenePainter";
import { usesMask } from "./sets";
import type { TileStore } from "./tiles";
import type { DrawnMap, FrameInfo } from "./types";
import { lettersLeft } from "./words";

/** What the checks (scripts/qa-world-map-*.mjs, `?debug`) read about the last frame. */

/**
 * The share of the tiles the last frame drew that were loaded (painted maps and terrain), and
 * the finest picture at the middle of the view with its magnification (CSS px per texel).
 */
export function coverageOf(view: MapView, { art, ground }: ScenePainter) {
  const upscale = (frame: [number, number, number, number], width: number) => ((frame[2] - frame[0]) * view.camera.scale) / width;
  const focus = view.maps.get(view.focusId), terrain = view.ground >= 0.9 ? ground.drawn.find((entry) => entry.alpha >= 0.9)?.terrain : undefined;
  const detail = terrain ? { source: "terrain", upscale: upscale(terrain.frame, terrain.art.width) } : focus?.art ? { source: "art", upscale: upscale(focus.frame, focus.art.width) } : null;
  return { tiles: art.drawn ? art.loaded / art.drawn : 1, drawn: art.drawn, detail };
}

/** The share of its own mask a map is drawn through. */
const maskedBy = ({ map, role, tone = 0 }: DrawnMap) => {
  if (role === "neighbour" || (role === "child" && map.mask)) return 1;
  if (role === "ancestor" || !usesMask(map)) return 0;
  return role === "focus" ? 1 - tone : 1;
};

/**
 * How the last frame is put together (for the overlap check): every map drawn with its part, its
 * share of its own mask, whether it gives way over the map in view, and whether an ancestor shows only its wash.
 */
export function compositionOf(view: MapView, { ground, wash }: ScenePainter, info: FrameInfo, renderer: MapRenderer, tiles: TileStore) {
  const { draws, held, passes, exclude } = layOut(info.drawn, view.dpr);
  return {
    dpr: view.dpr, width: view.width, height: view.height, focus: held?.map.id ?? info.focus.id, exclude,
    // The continents' ground drawn over the painted maps (deep in), with the part of the map it belongs to.
    ground: ground.drawn.map(({ map, alpha, clip }) => ({ id: map.id, alpha, clip, role: info.drawn.find((entry) => entry.map === map)?.role ?? null })),
    draws: info.drawn.map((entry) => {
      const { map, role = null, tone = 0, alpha, blur, screen, clip } = entry, order = draws.indexOf(entry);
      const layer = passes.findIndex(({ from, to }) => from <= order && order <= to), beside = role === "neighbour" || role === "child";
      return {
        id: map.id, name: map.name, type: map.type, depth: map.depth, role, alpha, tone, blur, screen, clip, mask: map.mask ?? null, masked: maskedBy(entry),
        excluded: role === "neighbour" ? exclude?.strength ?? 0 : 0,
        layer, under: beside && Boolean(passes[layer]?.blur || passes[layer]?.flat), order,
        // An ancestor's own picture shows only on the way to its wash (a world opening from a chart of worlds); at a
        // full wash its picture is never drawn (its parchment stands in while the wash is made).
        detail: role !== "ancestor" ? 1 : tone >= 0.999 ? 0 : 1 - (wash.ready(map) ? tone : 0),
        letters: held ? lettersLeft(view, entry, renderer.holes, (url) => Boolean(tiles.peek(url))) : 0,
      };
    }),
  };
}
