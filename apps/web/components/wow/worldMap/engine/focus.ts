import type { AtlasMap } from "@/lib/wow/worldMap/bundle";
import { contains, overlap, type Box } from "./camera";
import type { MapAreas } from "./mapAreas";
import type { MapView } from "./mapView";
import { holdFocus } from "./motion";
import { isWithin, liesIn, usesMask } from "./sets";
import type { DrawnMap } from "./types";

/** Least share of the free view a place must fill to become the map in view: a place in it, and one beside it. */
const MIN_SHARE = 0.2;
const MIN_SHARE_BESIDE = 0.45;

const openOf = (entry: DrawnMap) => entry.open ?? entry.alpha;

/**
 * Which map is the one in view: the deepest well-shown map under the point the reader looks at, with some
 * hysteresis towards the one in view so far (`motion.ts`), so the title does not flicker at a threshold.
 */
export class FocusPicker {
  /** Why the map in view is what it is; read by scripts/qa-world-map-zoom.mjs. */
  why: Record<string, unknown> = {};
  private readonly view: MapView;
  private readonly areas: Pick<MapAreas, "of" | "has">;
  /** Whether there is something to show once `held` hands over to its place: the place's picture and the wash behind it. */
  private readonly settled: (place: AtlasMap, held: AtlasMap) => boolean;
  // The point looked at (atlas), the zoom's direction now, and at rest the way the reader last zoomed.
  private x = 0;
  private y = 0;
  private zoom = 0;
  private way = 0;
  private free: Box = [0, 0, 1, 1];

  constructor(view: MapView, areas: Pick<MapAreas, "of" | "has">, settled: (place: AtlasMap, held: AtlasMap) => boolean) {
    this.view = view;
    this.areas = areas;
    this.settled = settled;
  }

  /** `free`: the part of the stage the panels leave free. */
  pick(drawn: DrawnMap[], [x, y]: readonly [number, number], free: Box, zoom: number, way: number): AtlasMap {
    this.x = x;
    this.y = y;
    this.free = free;
    this.zoom = zoom;
    this.way = way;
    const { maps, focusId } = this.view;
    const held = maps.get(focusId);
    const under = this.candidate(drawn, held);
    // (Only on the way out: entering a city, its zone around it is still bigger for a while.)
    const wider = under && under.map.id === focusId && way < 0 ? this.wider(drawn, under) : undefined;
    const candidate = wider ?? under;
    if (!candidate || !held || held.id === candidate.map.id) {
      this.why = { held: held?.id ?? -1, candidate: candidate?.map.id ?? -1 };
      return candidate?.map ?? drawn[0]?.map ?? held ?? maps.values().next().value as AtlasMap;
    }
    return this.stays(drawn, held, candidate, wider !== undefined) ? held : candidate.map;
  }

  /** The share of the free part of the view a drawn map covers. */
  // (A neighbour is drawn cut to what lies outside the map in view: as a place to go to it counts whole.)
  private share(entry: DrawnMap) {
    const { free } = this;
    return overlap(entry.role === "neighbour" ? entry.screen : entry.clip, free) / Math.max(1, (free[2] - free[0]) * (free[3] - free[1]));
  }

  /** How far the point is from a map's own middle (0 there, 1 at its edge): of two overlapping zones, the one the reader looks at is the one the view is centred on. */
  private off({ frame: f }: AtlasMap) {
    return Math.max(Math.abs(this.x - (f[0] + f[2]) / 2) / Math.max(1e-12, (f[2] - f[0]) / 2), Math.abs(this.y - (f[1] + f[3]) / 2) / Math.max(1e-12, (f[3] - f[1]) / 2));
  }

  private candidate(drawn: DrawnMap[], held: AtlasMap | undefined) {
    let best: DrawnMap | undefined;
    for (const entry of drawn) {
      if (!this.mayTake(entry, held)) continue;
      if (!best || entry.map.depth > best.map.depth) { best = entry; continue; }
      if (entry.map.depth < best.map.depth) continue;
      // Of two at one level, a place lying inside the other (a city in its zone) is the deeper one; else the one
      // the point is nearest the middle of.
      if (liesIn(entry.map, best.map) || (!liesIn(best.map, entry.map) && this.off(entry.map) < this.off(best.map))) best = entry;
    }
    return best;
  }

  /** Whether a drawn map may be the map in view: the point is on its land, and the view shows enough of it. */
  private mayTake(entry: DrawnMap, held: AtlasMap | undefined) {
    const { map, role } = entry, { view, x, y } = this;
    // (On its land — or on the map in view where that lies within it: Orgrimmar, which Durotar's mask leaves out.)
    if (openOf(entry) <= 0.5 || !(this.areas.has(map, x, y) || (held && held.id !== map.id && contains(held.frame, x, y) && liesIn(held, map)))) return false;
    if (map.depth === 0 || (role === "ancestor" && map.id !== view.focusId)) return true;
    // Zoomed out past its parent's whole size, a place is no longer the map in view (its parent at most).
    if (role !== "ancestor" && map.parent !== null && view.parentFit(map) > view.camera.scale * 1.03) return false;
    // The map in view itself, shrunk to a small part of the view (zooming out, or at rest after it), no longer
    // stands as its own candidate: the map around it takes over. (Zooming out, a place a fifth of the view while the
    // map around it shows twice that is left: Classic's Orgrimmar in Durotar.)
    if (map.id === view.focusId) return this.zoom > 0 || this.share(entry) >= (this.way < 0 ? 0.24 : 0.12);
    // A map beside the one in view whose own land is not read yet is no candidate (its rectangle may cover the view
    // where its land does not: Ashenvale's over Orgrimmar).
    if (role === "neighbour" && usesMask(map) && !this.areas.of(map)) return false;
    // It must also be what the view mostly shows (a city 7% of the view inside its zone is not yet): a true child of
    // the map in view may take over at a fifth of the view; anything else — a neighbour, a city the data puts beside
    // its zone — only once it fills nearly half of it.
    return this.share(entry) >= (view.maps.get(map.id)?.parent === view.focusId ? MIN_SHARE : MIN_SHARE_BESIDE);
  }

  /** A map of the candidate's level under the point that clearly shows more of the view (the zone all around a city the data puts beside it). */
  private wider(drawn: DrawnMap[], candidate: DrawnMap) {
    let best: DrawnMap | undefined, most = this.share(candidate) + 0.15;
    for (const entry of drawn) {
      // (By its rectangle: a zone's mask leaves out the city that lies in it — Durotar's, Orgrimmar.)
      if (entry === candidate || entry.map.depth !== candidate.map.depth || entry.role === "ancestor" || openOf(entry) <= 0.5 || !contains(entry.map.frame, this.x, this.y)) continue;
      const share = this.share(entry);
      if (share > most) { best = entry; most = share; }
    }
    return best;
  }

  /** With hysteresis: down into a child once it is clearly open, up once the map in view has clearly faded. */
  private stays(drawn: DrawnMap[], held: AtlasMap, candidate: DrawnMap, wider: boolean) {
    const { view, zoom, way } = this, { map } = candidate;
    const shown = drawn.find((entry) => entry.map.id === held.id);
    // A place lying inside the map in view (a city whose data puts it beside its zone, Orgrimmar by Durotar) is
    // a way down too: it is entered like a child, not swapped for like a neighbour.
    const relation = isWithin(view.set, map.id, held.id) || liesIn(map, held) ? "deeper"
      : isWithin(view.set, held.id, map.id) || liesIn(held, map) ? "above" : "other";
    const under = shown !== undefined && this.stillUnder(drawn, shown, candidate, relation);
    // (A map of its level that clearly shows more of the view on the way out — Durotar around Orgrimmar — takes over
    // at once: that margin is the hysteresis; the city's own openness would hold the title on it for another notch.)
    const keep = wider ? map.id : holdFocus({ id: held.id, alpha: shown ? openOf(shown) : 0, under }, { id: map.id, alpha: openOf(candidate) }, relation, way);
    // Down only once there is something to show: the child's whole picture (its smallest level) and the wash
    // the map in view turns into — never a child floating in an empty backdrop.
    // (Not for ever: past ~2× the map in view hands over anyway, rather than be shown blown up.)
    const ready = relation !== "deeper" || (shown?.upscale ?? 0) > 2.1 || this.settled(map, held);
    this.why = { held: held.id, candidate: map.id, relation, under, open: shown?.open ?? -1, zoom, keep, ready };
    return keep === held.id || !ready;
  }

  /** Whether the map in view is still under the point: inside its rectangle — or still filling a good part of the view. */
  private stillUnder(drawn: DrawnMap[], shown: DrawnMap, candidate: DrawnMap, relation: "deeper" | "above" | "other") {
    const { x, y, zoom, way } = this, held = shown.map, share = this.share(shown);
    // Beside it (zone rectangles overlap, a city may sit beside its zone in the data): the one that shows more of the
    // view wins, with a margin (no flip-flop between two halves), unless the point is clearly nearer the other's middle.
    if (relation === "other") return this.areas.has(held, x, y) && share + 0.15 >= this.share(candidate) && this.off(held) <= this.off(candidate.map) + 0.1;
    // Not up while the point is already over a place of its level that is opening (Classic's Orgrimmar lies
    // beside Durotar in the data): the reader is on the way in, not out.
    if (relation === "above" && zoom >= 0 && drawn.some((entry) => entry !== shown && entry.map.depth >= held.depth && openOf(entry) > 0.2 && contains(entry.map.frame, x, y))) return true;
    // Up a level: while zooming in only once it has all but left the view; at rest once it is a small part of it.
    const least = relation !== "above" || zoom < 0 ? 0.3 : zoom > 0 ? 0.04 : 0.12;
    // …and never kept once it has shrunk to a small part of the view (zooming out, or at rest after it).
    return (contains(held.frame, x, y) || share >= least) && (zoom > 0 || share >= (way < 0 ? 0.24 : 0.12));
  }
}
