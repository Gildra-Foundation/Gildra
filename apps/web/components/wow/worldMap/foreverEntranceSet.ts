import type { AtlasMap, Lang } from "@/lib/wow/worldMap/bundle";
import { mapSet, type MapSet } from "./engine/sets";

// Azeroth DB, /forever/map/riverglades/krol-dok-stronghold. The Forever client
// places area 2548 in continent 1415. Convert its two frames to atlas space.
function riverglades(parent: AtlasMap, lang: Lang): AtlasMap {
  const [x0, y0, x1, y1] = parent.frame;
  const x = (n: number) => x0 + (x1 - x0) * (n - 16) / (543.998 - 16);
  const y = (n: number) => y0 + (y1 - y0) * (n + 144.001) / (-496 + 144.001);
  const frame: AtlasMap["frame"] = [x(284.375), y(-353), x(357.125), y(-401.5)];
  return {
    id: 2548, slug: "riverglades", type: "zone", name: lang === "ru" ? "Ривергледс" : "Riverglades",
    parent: parent.id, children: [], depth: parent.depth + 1, frame, box: frame,
    page: false, portal: false, noTerrain: true,
    art: { url: "/images/wow/forever/riverglades/{x}_{y}.webp", width: 1002, height: 668, tileSize: 256, maxZoom: 0 },
  };
}

/** A guide's own artwork must never mutate the cached timeline or comparison set. */
export function foreverEntranceSet(set: MapSet, id: number, lang: Lang): MapSet {
  const hyjal = set.maps.get(198);
  if (id === 198 && hyjal) {
    const maps = new Map(set.maps);
    maps.set(198, { ...hyjal, mask: undefined, noTerrain: true, art: {
      url: "/images/wow/forever/raids/map-mount-hyjal.webp", width: 1002, height: 668, tileSize: 1002, maxZoom: 0,
    } });
    return { ...set, key: set.key + "-forever-hyjal", maps };
  }
  const east = set.maps.get(13);
  if (id !== 2548 || !east || set.maps.has(id)) return set;
  const maps = new Map(set.maps);
  maps.set(13, { ...east, children: [...east.children, id] });
  maps.set(id, riverglades(east, lang));
  return mapSet(set.key + "-forever-riverglades", maps.values());
}
