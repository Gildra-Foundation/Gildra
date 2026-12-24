import type { AtlasMap } from "@/lib/wow/worldMap/bundle";
import { areaOfBox, clipBox, intersects, overlap, smoothstep, type Box } from "./camera";
import { placeKeys } from "./compose";
import { blurOf, featherOf, upscaleOf } from "./lod";
import type { MapView } from "./mapView";
import { chainUp, isUnder, subtreeOf, usesMask, type MapSet } from "./sets";
import type { DrawnList, DrawnMap, DrawRole } from "./types";

/** What a frame is composed around. */
type Scene = {
  view: MapView; set: MapSet; stage: Box; hidden: ReadonlySet<number>;
  /** The map shown whole on purpose (its page, a click): it is open whatever its size in the view. */
  home: number | null;
  /** The map in view (the page's map, or the last frame's): it alone shows over its rectangle. */
  focus: number | null;
  /** The way up from it, and everything inside it. */
  chain: number[];
  within: Set<number>;
  out: DrawnList;
};
/** A child its map opens: `a` how far it is drawn, `n` how far the zoom opened it, `fill` its share of the free view. */
type Opening = { child: AtlasMap; a: number; n: number; area: number; fill: number; centre: boolean; box: Box };

const roleOf = (scene: Scene, id: number): DrawRole | undefined => {
  if (scene.focus === null) return undefined;
  if (id === scene.focus) return "focus";
  if (scene.within.has(id)) return scene.set.maps.get(id)?.parent === scene.focus ? "child" : "inside";
  return scene.chain.includes(id) ? "ancestor" : "neighbour";
};

/**
 * The maps to draw this frame, bottom first: each top map, then the children
 * it opens (bigger first, the smaller and more detailed ones over them), and
 * theirs. Neighbours stay: around a city you see its zone and the zones next
 * to it, out of focus as far as they are magnified. `home`: the map shown
 * whole on purpose; `artReady`: a map's smallest level is in.
 */
export function collectMaps(view: MapView, set: MapSet, home: number | null, artReady: (map: AtlasMap) => boolean): DrawnList {
  const focus = home !== null && set.maps.has(home) ? home : set.maps.has(view.focusId) ? view.focusId : null;
  const scene: Scene = {
    view, set, home, focus, stage: [0, 0, view.width, view.height], hidden: view.hiddenIn(set),
    chain: focus !== null ? chainUp(set, focus) : [], within: focus !== null ? subtreeOf(set, focus) : new Set(), out: [],
  };
  for (const map of set.maps.values()) if (map.depth === 0) visit(scene, map, 1, null);
  if (focus !== null) dropDoubles(scene);
  cutUnderFocus(scene);
  const list = aboveCover(scene, artReady);
  if (focus !== null) list.focus = set.maps.get(focus);
  return list;
}

/** `natural`: how far the zoom has opened it, whatever it is drawn at (a neighbour shows whole around the map in view, yet is not "open"). */
function visit(scene: Scene, map: AtlasMap, alpha: number, parentClip: Box | null, side = false, natural = alpha) {
  const { view, set, out } = scene, { art } = map;
  // (Hidden: another picture of its place stands for it now — unless the reader is on its way to it.)
  if (!art || (scene.hidden.has(map.id) && !scene.chain.includes(map.id))) return;
  const role = roleOf(scene, map.id);
  const screen = view.screenBox(map.frame);
  const clip = parentClip && !map.portal ? clipBox(screen, parentClip) : screen;
  if (clip[2] <= clip[0] || clip[3] <= clip[1] || !intersects(clip, scene.stage)) return;
  const upscale = upscaleOf(screen[2] - screen[0], art), whole = role === "neighbour" ? 1 : view.wholeUpscale(set, map);
  const entry: DrawnMap = { map, alpha, open: natural, screen, clip, upscale, blur: blurOf(upscale), side, role };
  if (role === "focus") {
    // The map in view is always crisp, and whole: never half see-through over the backdrop while the zoom hands
    // over to another level (the change of the map in view cross-fades the whole picture instead).
    if (!map.portal) entry.alpha = 1;
    entry.tone = smoothstep(0.5, 0.9, entry.alpha);
    // Magnified past its own detail on the way into one of its places (a fast zoom, before the hand-over): its
    // painted words give way and it goes softly out of focus — never shown blown up and sharp.
    entry.past = smoothstep(Math.max(1.7, whole * 1.3), Math.max(2.3, whole * 1.75), upscale);
    entry.blur *= entry.past;
  }
  out.push(entry);
  // A neighbour shows its own land only: the places inside it are not opened (no picture over another).
  if (role === "neighbour") return;
  const drawnAt = entry.alpha;
  const opened = openings(scene, entry, whole);
  if (role === "ancestor") backdrop(scene, entry, opened);
  // The way down to the map in view always stays (barely open, it still leads to the map drawn whole).
  for (let i = opened.length - 1; i >= 0; i--) {
    if (opened[i].a > 0.003) continue;
    if (scene.chain.includes(opened[i].child.id) && !opened[i].child.portal) opened[i].a = 0.004;
    else opened.splice(i, 1);
  }
  const framed = framedOf(view, opened);
  const rank = (o: Opening) => (o === framed ? 1 : framed && liesOver(o, framed) ? 2 : 0);
  opened.sort((p, q) => rank(p) - rank(q) || q.area - p.area);
  for (const o of opened) visit(scene, o.child, drawnAt * o.a, clip, framed !== null && rank(o) === 0, natural * o.n);
  // A world opened from the Cosmic map: the starry parchment around it falls back.
  let portal = 0;
  for (const o of opened) if (o.child.portal) portal = Math.max(portal, o.a);
  if (portal > 0) entry.alpha = drawnAt * (1 - 0.8 * portal);
}

/** How far each child of a drawn map is open. */
function openings(scene: Scene, { map, clip, screen, upscale }: DrawnMap, whole: number): Opening[] {
  const { view, set, stage } = scene, { width, height, quality } = view;
  const { top, right, bottom, left } = view.insets;
  const freeW = Math.max(80, width - left - right), freeH = Math.max(80, height - top - bottom);
  const mx = width / 2, my = height / 2;
  const density = ((screen[2] - screen[0]) * view.dpr) / Math.max(1, map.art?.width ?? 1);
  // Most of this map in view: the reader looks at it, not into one of its children
  // (Classic's continents fill most of its world map, yet the world map is what shows).
  const lookingAtParent = smoothstep(0.65, 0.85, overlap(clip, stage) / Math.max(1, areaOfBox(clip)));
  // Magnified past its own detail, a map hands over to the places in it, whatever their size in the view:
  // never a map shown blown up with its painted words while its children wait (relative to its size shown
  // whole: on a wide screen a whole map may already be a little magnified).
  const overDetail = smoothstep(Math.max(1.3, whole * 1.15), Math.max(1.75, whole * 1.55), upscale);
  const opened: Opening[] = [];
  for (const id of map.children) {
    const child = set.maps.get(id);
    // Floors and caves under a place (Cleft of Shadow under Orgrimmar) are not part of its surface.
    if (!child?.art || isUnder(child) || (scene.hidden.has(id) && !scene.chain.includes(id))) continue;
    const box = view.screenBox(child.frame);
    if (child.portal) {
      const side = Math.min(box[2] - box[0], box[3] - box[1]);
      // Only the world the camera heads for opens; its neighbours on the Cosmic map stay planets.
      const gap = Math.hypot(Math.max(box[0] - mx, 0, mx - box[2]), Math.max(box[1] - my, 0, my - box[3]));
      const a = scene.home === id ? 1 : smoothstep(0.34, 0.8, side / Math.min(width, height)) * (1 - smoothstep(0.05, 0.3, gap / Math.max(1, side)));
      if (a > 0.003) opened.push({ child, a, n: a, area: Infinity, fill: 0, centre: false, box });
      continue;
    }
    const seen = clipBox(box, clip);
    if (seen[2] <= seen[0] || seen[3] <= seen[1] || !intersects(seen, stage)) continue;
    // How much of the free part of the view (panels excluded) the child takes.
    const fill = Math.max((seen[2] - seen[0]) / freeW, (seen[3] - seen[1]) / freeH);
    // A child opens when the parent's picture runs out of detail, or when the child fills most of the view (a
    // continent framed on the world map). Detail alone does not open a small child (a city on a continent): it
    // must also take a fair part of the view. A map shown whole on purpose is open itself, whatever its parent's
    // picture (Classic's Kalimdor on Azeroth), and keeps its children closed until its own detail runs out.
    const fair = smoothstep(0.22, 0.45, fill);
    const a = scene.home === id ? 1
      : scene.home === map.id ? smoothstep(0.95 / quality, 1.3 / quality, density) * fair
      : Math.max(Math.min(smoothstep(0.6 / quality, 1.05 / quality, density), fair), smoothstep(0.5, 0.85, fill), overDetail) * (1 - lookingAtParent * (1 - overDetail));
    opened.push({ child, a, n: a, area: areaOfBox(box), fill, centre: seen[0] <= mx && mx <= seen[2] && seen[1] <= my && my <= seen[3], box });
  }
  return opened;
}

/**
 * An ancestor of the map in view turns into a backdrop as the way down to it opens; then the land around
 * comes from its other children (the neighbours), each its own land, instead of its own picture.
 */
function backdrop({ chain }: Scene, entry: DrawnMap, opened: Opening[]) {
  const next = opened.find((o) => chain.includes(o.child.id));
  // A world opening from the Cosmic map: the starry sheet is a backdrop as soon as the portal is half open.
  // Any other ancestor is only its calm wash: never its picture blown up with its painted words.
  const tone = next?.child.portal ? smoothstep(0.1, 0.5, entry.alpha * next.a) : 1;
  entry.tone = tone;
  for (const o of opened) {
    if (o.child.portal || chain.includes(o.child.id)) continue;
    // Strictly its own land: a neighbour without a mask is left out (the backdrop shows there).
    if (!o.child.mask) o.a = o.n = 0;
    // Other continents and worlds stay in the backdrop (the world's calm wash) until the view all but frames
    // them: no half-seen continent with its big painted title cut by the view's edge.
    else if (o.child.type === "continent" || o.child.type === "world") { if (o.a < 0.6) o.a = 0; }
    else o.a = Math.max(o.a, tone);
  }
}

/**
 * The child the reader looks into (at the centre, filling most of the view) lies over its neighbours, whose
 * rectangles would otherwise cover its edges; places inside it (a city in its zone) lie over it. Otherwise bigger
 * pictures first, the smaller ones over them. The one framed by the view: its centre nearest the centre of the
 * free area (a zone shown whole is framed; its bigger neighbour also covers the centre but sits off it).
 */
function framedOf(view: MapView, opened: Opening[]) {
  const { top, right, bottom, left } = view.insets;
  const fx = left + Math.max(80, view.width - left - right) / 2, fy = top + Math.max(80, view.height - top - bottom) / 2;
  let best: Opening | null = null, bestOff = Infinity;
  for (const o of opened) {
    if (!o.centre || o.fill < 0.45) continue;
    const [x0, y0, x1, y1] = o.box;
    const off = Math.hypot((x0 + x1) / 2 - fx, (y0 + y1) / 2 - fy) / Math.max(1, x1 - x0, y1 - y0);
    if (off < bestOff) { best = o; bestOff = off; }
  }
  return best;
}

/**
 * A place inside the framed map is much smaller than it (a city in its zone) and mostly over it (a city on the
 * edge of its zone counts); an overlapping neighbour of about its size (Pandaria by Khaz Algar) is not.
 */
const liesOver = (o: Opening, framed: Opening) => o.area < framed.area * 0.25 && overlap(framed.box, o.box) / Math.max(1, o.area) >= 0.3;

/** Two pictures of one place (phases, variants): only the one on the way to the map in view, or the first. */
function dropDoubles({ set, chain, within, out }: Scene) {
  const seen = new Map<string, number>();
  for (const id of chain) for (const key of placeKeys(set.maps.get(id))) seen.set(key, id);
  for (let i = 0; i < out.length; i++) {
    const { map } = out[i];
    if (map.depth === 0 || chain.includes(map.id) || within.has(map.id)) continue;
    const keys = placeKeys(map);
    if (keys.some((key) => seen.has(key) && seen.get(key) !== map.id)) { out.splice(i, 1); i -= 1; continue; }
    for (const key of keys) seen.set(key, map.id);
  }
}

/** The bounding box of `box` without `hole` (null when the hole covers it). */
export function outsideOf(box: Box, hole: Box): Box | null {
  const parts = ([
    [box[0], box[1], Math.min(box[2], hole[0]), box[3]], [Math.max(box[0], hole[2]), box[1], box[2], box[3]],
    [box[0], box[1], box[2], Math.min(box[3], hole[1])], [box[0], Math.max(box[1], hole[3]), box[2], box[3]],
  ] as Box[]).filter((b) => b[2] > b[0] && b[3] > b[1]);
  return parts.length ? parts.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]) : null;
}

/**
 * Under the solid part of the map in view nothing else shows: a neighbour is cut to what lies outside it
 * (no tiles asked for under it), and one wholly under it is not drawn at all.
 */
function cutUnderFocus({ view, stage, out }: Scene) {
  const held = out.find((entry) => entry.role === "focus");
  if (!held || held.alpha < 0.999 || (held.tone ?? 0) < 0.999 || held.map.depth === 0) return;
  const { screen, clip } = held, { dpr } = view;
  const ramp = featherOf((screen[2] - screen[0]) * dpr, (screen[3] - screen[1]) * dpr, dpr) / dpr;
  const core: Box = [clip[0] + ramp, clip[1] + ramp, clip[2] - ramp, clip[3] - ramp];
  if (core[2] <= core[0] || core[3] <= core[1]) return;
  for (let i = out.length - 1; i >= 0; i--) {
    if (out[i].role !== "neighbour") continue;
    const outside = outsideOf(out[i].clip, core);
    // A sliver beside it is left to the backdrop (not worth its mask and tiles).
    if (outside && overlap(outside, stage) >= view.width * view.height * 0.03) out[i].clip = outside;
    else out.splice(i, 1);
  }
}

/** A settled map whose solid part covers the whole view hides everything drawn before it. */
function aboveCover({ view, out }: Scene, artReady: (map: AtlasMap) => boolean): DrawnList {
  const { dpr, width, height } = view;
  for (let i = out.length - 1; i > 0; i--) {
    const entry = out[i], { map, screen: s, clip } = entry, focus = entry.role === "focus";
    if (entry.alpha < 0.995 || map.portal || entry.role === "neighbour" || (usesMask(map) && !(focus && (entry.tone ?? 0) >= 0.995))) continue;
    // (Only once it has something to show: a map whose smallest level is not in yet hides nothing.)
    // (Nor a map in view whose painted words give way, magnified past its detail: the backdrop shows through there.)
    if ((entry.past ?? 0) > 0.2 || !artReady(map)) continue;
    const f = map.depth === 0 ? 0 : featherOf((s[2] - s[0]) * dpr, (s[3] - s[1]) * dpr, dpr) / dpr;
    if (clip[0] + f > 0 || clip[1] + f > 0 || clip[2] - f < width || clip[3] - f < height) continue;
    // (The map in view's corner pieces fade out — corner 0.2 of its smaller side, up to 1.25× that from the corner:
    // a view that takes in one of its corners is not covered there.)
    const r = focus && map.depth > 0 ? 0.25 * Math.min(s[2] - s[0], s[3] - s[1]) : 0;
    if (r > 0 && (s[0] + r > 0 || s[2] - r < width) && (s[1] + r > 0 || s[3] - r < height)) continue;
    const shown: DrawnList = out.slice(i);
    shown.all = out;
    return shown;
  }
  return out;
}
