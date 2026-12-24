import type { ArtEra, AtlasBundle } from "@/lib/wow/worldMap/bundle";
import type { MapSet } from "@/components/wow/worldMap/engine/sets";
import { indexMarkers } from "../mapMarkers";

/** The places, points and events that exist in the maps on screen. `era`: the client era those maps are of (none: today's). */
export function eraIndex(bundle: AtlasBundle, base: MapSet, shown: MapSet, hidden: ReadonlySet<number>, era: ArtEra | undefined) {
  const maps = hidden.size ? new Map([...shown.maps].filter(([id]) => !hidden.has(id))) : shown.maps;
  // That era's own points (its client's portals and flight paths); a point leading to a map of another time is left out.
  const pois = (era?.pois ?? bundle.pois).filter((poi) => !(shown.key.endsWith("-forever-hyjal") && poi.map === 198) && maps.has(poi.map) && (poi.target === undefined || maps.has(poi.target)));
  // Events sit on the current maps' coordinates: shown where the era draws that map in the same place.
  // An older client draws its maps in other projections: there only maps with the current picture keep the points.
  const retail = !era || era.product === "wow";
  const events = bundle.events.filter((event) => {
    const now = event.map === null ? undefined : maps.get(event.map), current = event.map === null ? undefined : base.maps.get(event.map);
    return now && current && now.frame.every((v, i) => Math.abs(v - current.frame[i]) < 1e-9) && (retail || now.art?.url === current.art?.url);
  });
  return indexMarkers({ maps: [...maps.values()], pois, events });
}
export type EraIndex = ReturnType<typeof eraIndex>;
