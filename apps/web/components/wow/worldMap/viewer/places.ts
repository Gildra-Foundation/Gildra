import { mapPagePath, type ArtEraInfo, type AtlasEra, type AtlasMap, type AtlasPoi, type Lang } from "@/lib/wow/worldMap/bundle";
import { areaOfBox, contains } from "@gildra/farsight/camera";
import type { StageCrumb } from "../stage";
import { worldMapCopy } from "../worldMapCopy";
import { artErasAt, artKey, restOf } from "../worldMapModel";

/** What the panels around the map say about the place in view. Pure (unit-tested). */

type Maps = ReadonlyMap<number, AtlasMap>;
const parentOf = (maps: Maps, map: AtlasMap) => (map.parent === null ? undefined : maps.get(map.parent));

/** The child of a map under a point of it (0..1): the overview inset opens the zone clicked. */
export function childAt(maps: Maps, id: number, x: number, y: number) {
  const map = maps.get(id);
  if (!map) return null;
  const [x0, y0, x1, y1] = map.frame, ax = x0 + x * (x1 - x0), ay = y0 + y * (y1 - y0);
  let best: AtlasMap | null = null;
  for (const child of map.children.map((at) => maps.get(at))) {
    if (child?.art && contains(child.box, ax, ay) && (!best || areaOfBox(child.box) < areaOfBox(best.box))) best = child;
  }
  return best?.id ?? null;
}

/** The zones of a continent, the cities of a zone: the places one level down that the era draws. */
function placesIn(maps: Maps, map: AtlasMap, lang: Lang) {
  // Two maps of one name (a keep on two floors) are one place in the list.
  const named = new Map<string, AtlasMap>();
  for (const child of map.children.map((id) => maps.get(id))) {
    if (child?.art && child.type !== "dungeon" && child.type !== "orphan" && !named.has(child.name)) named.set(child.name, child);
  }
  return [...named.values()].sort((a, b) => a.name.localeCompare(b.name, lang));
}

/** The list of places under the map in view: its own, or its neighbours when nothing lies in it (as the page's own HTML does). */
export function listedPlaces(maps: Maps, focus: AtlasMap, lang: Lang) {
  const above = parentOf(maps, focus), own = placesIn(maps, focus, lang);
  const listed = above && above.type !== "cosmic" && !own.length ? above : focus;
  return {
    title: worldMapCopy[lang].children[listed.type === "zone" && parentOf(maps, listed)?.type === "zone" ? "city" : listed.type],
    kind: listed.type === "continent" ? "zone" as const : "city" as const,
    places: (listed === focus ? own : placesIn(maps, listed, lang)).map((map) => ({ map, ...(focus.type === "cosmic" ? { places: placesIn(maps, map, lang) } : {}) })),
  };
}

/** A place and the one around it: "Orgrimmar, Durotar". */
export function whereabouts(maps: Maps, id: number) {
  const names: string[] = [];
  for (let map = maps.get(id); map && names.length < 2; map = parentOf(maps, map)) if (map.type !== "cosmic") names.push(map.name);
  return names.join(", ");
}

/** The centre of an indoor map on the nearest parent with a poster. This isn't an entrance. */
export function posterArea(maps: Maps, id: number) {
  const map = maps.get(id);
  if (!map || map.page) return null;
  let parent = parentOf(maps, map);
  while (parent && !parent.page) parent = parentOf(maps, parent);
  if (!parent) return null;
  const [left, top, right, bottom] = parent.frame;
  const [x0, y0, x1, y1] = map.box;
  const x = ((x0 + x1) / 2 - left) / (right - left);
  const y = ((y0 + y1) / 2 - top) / (bottom - top);
  const center = x >= 0 && x <= 1 && y >= 0 && y <= 1 ? { x: Math.round(x * 100), y: Math.round(y * 100) } : null;
  return { type: "area" as const, map, parent, center };
}

export type PosterArea = NonNullable<ReturnType<typeof posterArea>>;

/** The name of the map a portal leads to. */
export const leadsTo = (maps: Maps | undefined, poi: AtlasPoi) => (poi.kind === "portal" && poi.target !== undefined ? maps?.get(poi.target)?.name : undefined);

/** The map of the overview inset: the continent around a zone or city, the world around a continent. */
export function overviewOf(maps: Maps, focus: AtlasMap) {
  if (focus.type === "cosmic" || focus.type === "world") return null;
  let up = parentOf(maps, focus);
  while (up && focus.type !== "continent" && up.type !== "continent" && up.type !== "world" && up.parent !== null) up = maps.get(up.parent);
  return up?.art && up.type !== "cosmic" ? up : null;
}

/** The trail over the title: the maps from the top one down to the one in view. */
export function trailOf(chain: AtlasMap[], homeId: number | null, lang: Lang): StageCrumb[] {
  const { title } = worldMapCopy[lang], prefix = lang === "ru" ? "/ru" : "", home = `${prefix}/wow/map`;
  return [
    { label: "World of Warcraft", href: prefix || "/" },
    // An era without the Cosmic map still sits under the world map's own page.
    ...(chain[0] && chain[0].id !== homeId ? [{ label: title, href: home }] : []),
    ...chain.map((map) => (map.id === homeId ? { label: title, href: home, mapId: map.id } : { label: map.name, href: map.page ? `${prefix}${mapPagePath(map)}` : undefined, mapId: map.id })),
  ];
}

/** Other eras that draw the map in view differently from now: what "Compare" can show. */
export function changedEras(focus: AtlasMap, eras: AtlasEra[], art: ArtEraInfo[], now: ArtEraInfo[]) {
  if (eras.length < 2) return [];
  const touches = (infos: ArtEraInfo[]) => infos.some((info) => info.changed.some((id) => id === focus.id || id === focus.parent));
  const key = artKey(now), here = touches(now);
  return eras.filter((era) => {
    const infos = artErasAt(art, restOf(eras, era));
    return artKey(infos) !== key && (here || touches(infos));
  });
}

/** The name of a picture: its client era's, or the phase of the map in view (Fall of Theramore). */
export const pictureName = (infos: ArtEraInfo[], focus: AtlasMap | null) =>
  ((focus && infos.slice(1).find((info) => info.changed.includes(focus.id))) ?? infos[0])?.name;
