import type { AtlasMap } from "@/lib/wow/worldMap/bundle";
import { areaAt, areaCentre, loadArea, type Area } from "./area";
import { contains } from "./camera";
import type { MapView } from "./mapView";
import { Once } from "./once";
import { isUnder, usesMask } from "./sets";

/** Whose land an atlas point lies on: the own areas of the zones and cities, each read off its mask once. */
export class MapAreas {
  private readonly view: MapView;
  private readonly areas: Once<Area>;
  constructor(view: MapView, ready: () => void) {
    this.view = view;
    this.areas = new Once(ready);
  }

  /** The own-area grid of a zone or city; null for other maps or while it loads. */
  of(map: AtlasMap): Area | null {
    if (!map.mask || !map.art || !usesMask(map)) return null;
    const known = this.areas.peek(map.mask);
    return known === undefined ? this.areas.load(map.mask, loadArea(map.mask, map.art.width / map.art.height)) : known;
  }

  /**
   * Whether an atlas point lies on a map's own land: inside its rectangle and — for a zone or city with a mask —
   * on the white of its mask (zone rectangles overlap; their land does not). Until the mask is read: the rectangle.
   */
  has(map: AtlasMap, x: number, y: number) {
    const f = map.frame;
    if (!contains(f, x, y)) return false;
    const area = this.of(map);
    if (!area || areaAt(area, (x - f[0]) / (f[2] - f[0]), (y - f[1]) / (f[3] - f[1])) >= 0.5) return true;
    // Its own places count as its land (a zone's mask may leave out its city: Classic's Durotar, Orgrimmar).
    return map.children.some((id) => {
      const child = this.view.maps.get(id);
      return child?.art && !isUnder(child) && contains(child.frame, x, y);
    });
  }

  /** A point well inside a map's own land (atlas space): its mask's deepest point, else its rectangle's middle. */
  point(id: number): [number, number] | null {
    const map = this.view.maps.get(id);
    if (!map) return null;
    const area = this.of(map);
    const [x, y] = (area && areaCentre(area)) ?? [0.5, 0.5];
    return this.view.mapPoint(map, x, y);
  }
}
