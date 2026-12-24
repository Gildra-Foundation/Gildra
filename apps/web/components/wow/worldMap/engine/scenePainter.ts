import type { AtlasMap } from "@/lib/wow/worldMap/bundle";
import { ArtPainter, type ArtStyle } from "./artPainter";
import { clipBox, smoothstep } from "./camera";
import { coreOf, layOut, type Exclude } from "./compose";
import type { MapRenderer } from "./gl";
import { Ground } from "./ground";
import { blurRadiusPx, desatOf, dimOf, layerScale, radiusOfKey, upscaleOf, vignetteOf } from "./lod";
import type { MapView } from "./mapView";
import type { MapSet } from "./sets";
import type { TileStore } from "./tiles";
import type { DrawnList, DrawnMap, FrameState, MapEffect } from "./types";
import { WashPainter } from "./wash";
import { givesWay, wordsOf } from "./words";

/** Clouds: about eight cells across a world. */
const CLOUD_CELL = 0.09;
const WATER_CELL = 22;

/** Draws the maps of one set as a frame shows them: the backdrops, the maps in their passes, the ground over them, the lights. */
export class ScenePainter {
  readonly art: ArtPainter;
  readonly wash: WashPainter;
  readonly ground: Ground;
  private readonly view: MapView;
  private readonly renderer: MapRenderer;
  private readonly frame: FrameState;
  private effects: Array<MapEffect & { phase: number }> = [];

  constructor(view: MapView, renderer: MapRenderer, tiles: TileStore, frame: FrameState, ready: () => void) {
    this.view = view;
    this.renderer = renderer;
    this.frame = frame;
    this.art = new ArtPainter(view, renderer, tiles, frame, ready);
    this.wash = new WashPainter(view, renderer, tiles, frame);
    this.ground = new Ground(view, this.art, frame, ready);
  }

  setEffects(list: MapEffect[]) { this.effects = list.map((effect, i) => ({ ...effect, phase: (i * 0.618) % 1 })); }

  /** Clears the canvas; `time`: the living layers' clock (s). */
  begin(width: number, height: number, time: number) {
    const { view, renderer, frame } = this, { camera: { x, y, scale }, dpr } = view;
    this.art.drawn = this.art.loaded = 0;
    const cell = WATER_CELL * dpr;
    renderer.begin(width, height, time,
      [1 / (CLOUD_CELL * scale * dpr), (x - view.width / 2 / scale) / CLOUD_CELL, (y - view.height / 2 / scale) / CLOUD_CELL],
      [1 / cell, ((x * scale - view.width / 2) * dpr / cell) % 4096, ((y * scale - view.height / 2) * dpr / cell) % 4096]);
    // (The clouds fade out once a zone fills the screen.)
    frame.cloud = view.alive ? 1 - smoothstep(600, 2600, CLOUD_CELL * scale) : 0;
    frame.water = view.alive ? 1 : 0;
  }

  /** Asks for the tiles a set needs in this view; returns the share already loaded. */
  prefetch(list: DrawnList) {
    let ready = 0, total = 0;
    for (const { map, role, alpha, blur, upscale, screen, clip } of list) {
      if (!map.art) continue;
      // An ancestor shows only its wash: that is what has to be ready (made from its smallest level).
      if (role === "ancestor" && !map.portal) {
        total += 1;
        if (this.wash.settled(map)) ready += 1;
        continue;
      }
      if (alpha < 0.3) continue;
      const count = this.art.ask(map, map.art, screen, clip, { levelScale: blur > 0.06 ? layerScale(blurRadiusPx(blur, this.view.dpr, upscale)) : 1 });
      ready += count.ready;
      total += count.total;
    }
    return total ? ready / total : 1;
  }

  /**
   * Runs of out-of-focus maps go through one blurred offscreen layer each;
   * the terrain and a hovered child come last.
   */
  draw(list: DrawnList, set: MapSet) {
    const { view, renderer, frame } = this, { dpr } = view;
    // The maps around give way over the rectangle of the map in view, along its own soft edge, as it shows whole.
    const { draws, held, passes, exclude } = layOut(list, dpr);
    for (const { from, to, blur, flat } of passes) {
      const radius = radiusOfKey(blur) * dpr, scale = blur > 0 ? layerScale(radius) : 1;
      if (blur > 0 || flat) renderer.beginLayer(scale);
      let upscale = 0;
      for (let i = from; i <= to; i++) {
        upscale += draws[i].upscale;
        this.drawMap(draws[i], list.focus, exclude, scale);
      }
      upscale /= to - from + 1;
      if (blur > 0) renderer.endLayer(radius / scale, dimOf(upscale), desatOf(upscale), vignetteOf(upscale));
      else if (flat) renderer.endLayer(0, 0, 0);
      renderer.setUnder(false);
    }
    // (The maps hidden under one that covers the view still carry their continent's terrain.)
    this.ground.draw(list.all ?? list, set, frame.water, () => (held ? wordsOf(view, held, renderer.holes) : []));
    if (set === view.set && view.hoverId !== null) this.peek(draws, set.maps.get(view.hoverId));
  }

  private drawMap(entry: DrawnMap, focus: AtlasMap | undefined, exclude: Exclude | null, levelScale: number) {
    const { view, renderer, frame, wash } = this, { map, role, screen, clip } = entry, { art } = map;
    const hovered = view.hoverId === map.id && entry.alpha < 0.98;
    let alpha = hovered ? Math.max(entry.alpha, 0.3) : entry.alpha;
    if (!art || alpha < 0.003) return;
    const tone = role === "ancestor" ? entry.tone ?? 0 : 0;
    const washed = tone > 0.003 && wash.draw(entry, alpha, frame.cloud);
    // Only the wash: its own picture (and its words) is gone. While the wash is being made (a jump far away, an
    // era just switched) calm parchment stands in — never an empty void, never its picture blown up.
    if (tone >= 0.999) {
      if (!washed) wash.drawPaper(entry, alpha);
      // Zooming out, the parent of the map in view is the next to show whole: its picture is asked for ahead,
      // so it comes in sharp rather than from its coarsest level.
      if (frame.way < 0 && map.id === focus?.parent) this.art.ask(map, art, screen, clip);
      return;
    }
    // The map in view becomes the backdrop as soon as the zoom goes into one of its places: its wash is made ahead.
    // Not in yet itself (a jump far away): parchment under it, never an empty frame.
    if (role === "focus") {
      wash.ask(map);
      if (!this.art.ready(map)) wash.drawPaper(entry, alpha);
    }
    if (washed) alpha *= 1 - tone;
    // Neighbours in one layer: each only where the ones before it left the layer empty.
    renderer.setUnder((role === "neighbour" || role === "child") && renderer.inLayer);
    this.art.draw(map, art, screen, clip, this.styleOf(entry, focus, exclude, alpha, hovered, levelScale));
  }

  private styleOf(entry: DrawnMap, focus: AtlasMap | undefined, exclude: Exclude | null, alpha: number, hovered: boolean, levelScale: number): ArtStyle {
    const { map, role } = entry, { cloud, water } = this.frame;
    const inFocus = role === "focus", beside = role === "neighbour", land = map.type !== "cosmic";
    return {
      alpha, levelScale, light: hovered ? 0.55 : 0, edge: entry.side ? 1.6 : 1,
      // The map in view shows whole (its painted surroundings too) once open; a neighbour only its own land.
      maskStrength: inFocus ? 1 - (entry.tone ?? 0) : 1,
      ownLand: beside || role === "child",
      exclude: beside ? exclude : null,
      hidden: beside && exclude && exclude.strength >= 0.999 ? coreOf(exclude) : undefined,
      cloud: land ? cloud * (map.depth <= 2 || map.type === "continent" ? 1 : 0.6) : 0,
      // No shimmer on a backdrop out of focus (nor its land mask to load): it would not show.
      water: land && entry.blur < 0.3 ? water : 0,
      // The painted frames' corner pieces go (the map in view's border is under its soft edge already).
      corner: map.depth === 0 ? 0 : inFocus ? 0.2 : beside || role === "ancestor" ? 0.16 : 0,
      sharp: inFocus,
      // Only the map in view is named: its own words stay (until it is magnified past its detail), every other
      // map's go — around it (no second "STORMWIND" over the city) and in it.
      ...(focus && (!inFocus || (entry.past ?? 0) > 0.2) ? givesWay(this.view, entry, focus, this.renderer.holes) : null),
    };
  }

  /** A hovered child that is not drawn yet peeks through its parent: only its own land, lit, without its words (its name is the hover plaque's). */
  private peek(draws: DrawnMap[], map: AtlasMap | undefined) {
    if (!map?.art || draws.some((entry) => entry.map.id === map.id)) return;
    const parent = draws.find((entry) => entry.map.id === map.parent);
    if (!parent) return;
    const screen = this.view.screenBox(map.frame), clip = clipBox(screen, parent.clip);
    if (clip[2] <= clip[0] || clip[3] <= clip[1]) return;
    const entry: DrawnMap = { map, alpha: 0.3, screen, clip, upscale: upscaleOf(screen[2] - screen[0], map.art), blur: 0 };
    this.art.draw(map, map.art, screen, clip, { alpha: 0.3, light: 0.55, ownLand: true, ...givesWay(this.view, entry, map, this.renderer.holes) });
  }

  /** The lights of the living map, only over a map shown in focus. */
  drawEffects(drawn: DrawnMap[]) {
    const { view, renderer } = this, { dpr } = view;
    if (!view.alive) return;
    for (const { map, x, y, kind, phase } of this.effects) {
      const entry = drawn.find((e) => e.map.id === map && e.alpha > 0.6 && e.blur < 0.3);
      if (!entry) continue;
      const [sx, sy] = view.project(...view.mapPoint(entry.map, x, y));
      if (sx < -60 || sy < -60 || sx > view.width + 60 || sy > view.height + 60) continue;
      const capital = kind === "capital", r = (capital ? 34 : 15) * dpr;
      renderer.draw(renderer.blank, {
        rect: [sx * dpr - r, sy * dpr - r, sx * dpr + r, sy * dpr + r], uv: [0, 0, 1, 1], alpha: entry.alpha, frame: [0, 0, renderer.width, renderer.height],
        fx: { kind: capital ? 1 : 2, color: capital ? [1, 0.76, 0.42, phase] : [0.58, 0.62, 1, phase] },
      });
    }
  }
}
