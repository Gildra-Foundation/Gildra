import type { AtlasMap } from "./maps";
import { areaOfBox, clamp, contains, easeInOut, smoothstep, toAtlas, type Camera } from "./camera";
import type { Terrain } from "./cameraLimits";
import { collectMaps } from "./collect";
import { FocusPicker } from "./focus";
import { FramePace } from "./framePace";
import { MapGestures } from "./gestures";
import { MapRenderer } from "./gl";
import { MapAreas } from "./mapAreas";
import { fadeOut, FOCUS_FADE, SLOW_FRAME } from "./motion";
import { MovingView } from "./movingView";
import { compositionOf, coverageOf } from "./probe";
import { ScenePainter } from "./scenePainter";
import { chainUp, isUnder, transferCamera, type MapSet } from "./sets";
import { TileStore } from "./tiles";
import type { DrawnList, DrawnMap, EngineEvents, EngineOptions, FrameInfo, FrameState, MapEffect } from "./types";

/** The map in view, unchanged this long during a move, is told to the page (ms). */
const FOCUS_TELL = 450;
const FADE_ERA = 900;
const DEFAULTS: EngineOptions = { alive: true, reducedMotion: false, insets: { top: 0, right: 0, bottom: 0, left: 0 } };
/** Longest wait for an era's picture to load before it fades in anyway. */
const ERA_WAIT = 2500;

/**
 * Farsight: a camera over nested maps that fade in at their places as you
 * zoom — continent → zones → cities, a chart of worlds → worlds through a round
 * portal. `surface` takes the pointer and the wheel, `canvas` fills it. This class runs the frames: moves the view (`movingView.ts`, input in
 * `gestures.ts`), draws the maps of the moment (`collect.ts`, `scenePainter.ts`),
 * finds the map in view (`focus.ts`) and tells the page. Eras swap the maps with
 * a cross-fade once the new picture has loaded; the compare mode splits the view
 * at a divider.
 */
export class Farsight extends MovingView {
  /** The era fading out, and the one whose picture is on its way. */
  fromSet: MapSet | null = null;
  pending: { set: MapSet; anchor: number | null; since: number } | null = null;
  readonly canvas: HTMLCanvasElement;
  readonly surface: HTMLElement;
  readonly events: EngineEvents;
  readonly renderer: MapRenderer;
  readonly tiles: TileStore;
  raf = 0;
  dirty = true;
  visible = true;
  lost = false;
  lastInfo: FrameInfo | null = null;
  /** The frame before the map in view changed, fading out over the new one. */
  crossfade: { camera: Camera; start: number; width: number; height: number } | null = null;
  /** The map in view changed while the camera moved: told to the page once it rests (or has stayed a moment). */
  focusUntold = false;
  focusSince = 0;
  private readonly frame: FrameState = { now: 0, dt: 16, moving: false, zoomDir: 0, way: 0, cloud: 0, water: 0, fadingUntil: 0 };
  private readonly scene: ScenePainter;
  private readonly areas: MapAreas;
  private readonly picker: FocusPicker;
  private readonly gestures: MapGestures;
  private readonly pace = new FramePace();
  private readonly off = new AbortController();
  private readonly start = performance.now();
  /** The living layers' clock (s): it stands while they are off. */
  private time = 0;
  private compare: { left: MapSet; at: number } | null = null;
  private eraStart = 0;
  private settleTimer = 0;
  private lastFrame = 0;
  private lastScale = 0;
  private movedAt = 0;
  /** The frame was put together around the map in view before this one: the next is due. */
  private recompose = false;
  private residentOnce = false;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement, surface: HTMLElement, base: MapSet, events: EngineEvents = {}, options: Partial<EngineOptions> = {}) {
    super(base, { ...DEFAULTS, ...options });
    this.canvas = canvas;
    this.surface = surface;
    this.events = events;
    this.renderer = new MapRenderer(canvas);
    const coarse = matchMedia("(pointer: coarse)").matches;
    this.quality = coarse && (navigator.hardwareConcurrency || 4) <= 4 ? 0.75 : 1;
    // GPU memory for tiles: ~500 tiles of 256² on desktop, ~220 on phones, ~150 on dense (DPR ≥ 2) phones.
    const dense = coarse && (window.devicePixelRatio || 1) >= 2;
    this.tiles = new TileStore(this.renderer.gl, (dense ? 40 : coarse ? 56 : 128) * 1048576, coarse ? 4 : 6);
    const ready = () => this.invalidate();
    this.tiles.onReady = ready;
    this.scene = new ScenePainter(this, this.renderer, this.tiles, this.frame, ready);
    this.areas = new MapAreas(this, ready);
    this.picker = new FocusPicker(this, this.areas, (place, held) => this.scene.art.settled(place) && this.scene.wash.settled(held));
    this.gestures = new MapGestures(this, surface);
    this.resize();
    this.watch();
    this.watchDpr();
  }

  private watch() {
    const { signal } = this.off, { canvas, surface } = this;
    const size = new ResizeObserver(() => this.resize());
    const seen = new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; if (this.visible) this.invalidate(); });
    size.observe(surface);
    seen.observe(surface);
    signal.addEventListener("abort", () => { size.disconnect(); seen.disconnect(); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) this.invalidate(); }, { signal });
    // A lost GL context (driver reset, too many tabs): stop drawing, then rebuild everything when it comes back.
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      this.lost = true;
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }, { signal });
    canvas.addEventListener("webglcontextrestored", () => {
      this.lost = false;
      this.renderer.init();
      this.tiles.reset();
      this.applyDpr();
      this.invalidate();
    }, { signal });
  }

  /** The window moved to a screen of another pixel density: redraw at the new one. */
  private watchDpr() {
    const change = () => { this.applyDpr(); this.invalidate(); this.watchDpr(); };
    matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`).addEventListener("change", change, { once: true, signal: this.off.signal });
  }

  destroy() {
    this.disposed = true;
    this.off.abort();
    this.gestures.dispose();
    cancelAnimationFrame(this.raf);
    window.clearTimeout(this.settleTimer);
    this.tiles.dispose();
    this.renderer.dispose();
    this.renderer.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  // ---------------------------------------------------------------- for the page

  get view() { return this.camera; }
  get size() { return { width: this.width, height: this.height }; }
  get viewInsets() { return this.insets; }

  setOptions(next: Partial<EngineOptions>) {
    const home = this.stillHome(), was = this.insets, now = next.insets;
    this.options = { ...this.options, ...next };
    // Panels that changed size refit a map shown whole; the overview's corner only shapes the next fits
    // (no jump of the view, no second set of tiles right after it loaded).
    const sides = now && (now.top !== was.top || now.right !== was.right || now.bottom !== was.bottom || now.left !== was.left);
    if (home !== null && sides) this.refitHome(home);
    // (Panels that changed once a zoom out came to rest, the top map then shown smaller than whole: up to it at once.)
    else if (sides && !this.moving && !this.atRestoredView) {
      const b = this.bounds(this.camera);
      if (b && this.camera.scale < b.min * (1 - 1e-6)) { this.camera = this.limits.limit(this.camera); this.scheduleSettle(); }
    }
    this.invalidate();
  }

  /**
   * Show another moment of the timeline. The camera keeps the place it looks at
   * (anchored on the deepest map of the focus chain that exists then, else on
   * `anchor`'s chain); with `animate` the new picture is loaded first, then
   * cross-fades in.
   */
  setMapSet(next: MapSet, animate: boolean | { animate?: boolean; anchor?: number | null } = true) {
    const { animate: fade = true, anchor = null } = typeof animate === "boolean" ? { animate } : animate;
    this.pending = null;
    if (next === this.set || next.key === this.set.key) return;
    // Without animation (a link opening in its era) the page's map is the anchor: the link's view is relative to it.
    if (!fade || this.options.reducedMotion) { this.switchSet(next, anchor, false, !fade); return; }
    this.pending = { set: next, anchor, since: performance.now() };
    this.invalidate();
  }

  private switchSet(next: MapSet, anchor: number | null, fade: boolean, anchorFirst = false) {
    this.fromSet = fade ? this.set : null;
    this.moveTo(next, anchor, anchorFirst);
    this.eraStart = performance.now();
    this.events.set?.(next);
    this.invalidate();
    this.scheduleSettle();
  }

  /**
   * Places that glow on the living map: capitals pulse slowly, portals swirl. Points in their
   * map's 0..1 space; drawn only over a map shown in focus (not out of focus, not while reduced motion).
   */
  setEffects(list: MapEffect[]) { this.scene.setEffects(list); this.invalidate(); }
  /** Split view: `left` on the left of the divider, the current maps on the right. */
  setCompare(compare: { left: MapSet; at: number } | null) { this.compare = compare; this.invalidate(); }
  /** Maps of a set not shown at the moment (another picture of their place stands for them). */
  setHidden(key: string, ids: ReadonlySet<number>) {
    const known = this.hidden.get(key);
    if (known && known.size === ids.size && [...ids].every((id) => known.has(id))) return;
    this.hidden.set(key, ids);
    this.invalidate();
  }
  /** Highlight a child map from outside (its label is hovered). */
  highlight(id: number | null) {
    const next = id !== null && this.maps.has(id) ? id : null;
    if (next === this.hoverId) return;
    this.hoverId = next;
    this.invalidate();
  }

  /** The chain from the top map down to a map. */
  chain(id: number) { return chainUp(this.set, id).reverse().map((at) => this.maps.get(at) as AtlasMap); }

  drillTarget(sx: number, sy: number): AtlasMap | null {
    const [x, y] = this.unproject(sx, sy);
    // The deepest settled map under the point is the base; its children are the targets.
    let base: AtlasMap | null = null;
    for (const { map, alpha } of this.lastInfo?.drawn ?? []) if (alpha > 0.55 && map.depth >= (base?.depth ?? -1) && contains(this.shownBox(map), x, y)) base = map;
    let best: AtlasMap | null = null;
    for (const id of base?.children ?? []) {
      const child = this.maps.get(id);
      if (!child?.art || !contains(child.box, x, y) || isUnder(child) || this.hiddenIn(this.set).has(id) || !this.areas.has(child, x, y)) continue;
      if (!best || areaOfBox(child.box) < areaOfBox(best.box)) best = child;
    }
    return best;
  }

  // ---------------------------------------------------------------- for checks of the picture

  get shown() { return this.set.shown; }
  get focusWhy() { return this.picker.why; }
  get frameCount() { return this.pace.frames; }
  bounds(camera: Camera) { return this.limits.bounds(camera); }
  pinOff(camera: Camera) { return this.limits.pinOff(camera); }
  zoomRoom(at?: { x: number; y: number }) { return this.limits.room(at); }
  areaPoint(id: number) { return this.areas.point(id); }
  coverage() { return coverageOf(this, this.scene); }
  composition() { return this.lastInfo && compositionOf(this, this.scene, this.lastInfo, this.renderer, this.tiles); }
  /** GPU memory, tiles, frame timings (CPU per frame and intervals while moving). */
  stats() {
    const { tiles, renderer, dpr, quality } = this, uploads = [...tiles.uploadTimes].sort((a, b) => a - b);
    return {
      ...this.pace.stats(), tiles: tiles.loadedCount, entries: tiles.count, gpuMB: Math.round((tiles.bytes + renderer.layerBytes) / 1048576), dpr, quality,
      uploadMsMax: uploads.at(-1) ?? 0, uploadMsP95: uploads[Math.floor(uploads.length * 0.95)] ?? 0,
      drawn: this.lastInfo?.drawn.length ?? 0, set: this.set.key, pending: Boolean(this.pending),
    };
  }

  // ---------------------------------------------------------------- what the moving view and the gestures ask for

  invalidate() {
    this.dirty = true;
    if (!this.raf && !this.disposed && !this.lost) this.next();
  }
  private next() { this.raf = requestAnimationFrame((t) => this.tick(t)); }

  protected hasGround(terrain: Terrain, x: number, y: number) { return this.scene.ground.has(terrain, x, y); }
  tapBackground() { this.events.background?.(); }

  setHover(map: AtlasMap | null) {
    const id = map?.id ?? null;
    if (id === this.hoverId) return;
    this.hoverId = id;
    this.surface.style.cursor = map ? "pointer" : "";
    this.events.hover?.(map);
    this.invalidate();
  }

  /** The page hides what follows the pointer (the hover name) while the view moves: at once, before its next frame. */
  markMoving() { this.setMoving(true); }
  private setMoving(on: boolean) { if (on !== this.surface.hasAttribute("data-moving")) this.surface.toggleAttribute("data-moving", on); }

  protected blink(change: () => void) {
    const { style } = this.canvas;
    style.transition = "opacity 180ms ease";
    style.opacity = "0";
    window.setTimeout(() => {
      if (this.disposed) return;
      change();
      style.opacity = "1";
    }, 190);
  }

  // (The name under the pointer comes back when the pointer moves, not by itself under a resting one: after a
  // wheel zoom a zone's name would otherwise pop up over the map the reader just zoomed to.)
  scheduleSettle() {
    window.clearTimeout(this.settleTimer);
    this.settleTimer = window.setTimeout(() => {
      if (!this.lastInfo || this.disposed) return;
      if (this.moving) this.scheduleSettle();
      else this.events.settle?.(this.lastInfo);
    }, 260);
  }

  resize() {
    const rect = this.surface.getBoundingClientRect(), width = Math.max(1, rect.width), height = Math.max(1, rect.height);
    const first = this.width <= 1, home = first ? null : this.stillHome();
    if (!first && (width !== this.width || height !== this.height)) {
      // Keep the same span of the atlas visible across a resize.
      const kx = width / this.width, ky = height / this.height;
      this.camera = { ...this.camera, scale: this.camera.scale * Math.min(kx, ky) ** 0.5 * Math.max(kx, ky) ** 0.5 };
    }
    this.width = width;
    this.height = height;
    if (home !== null) this.refitHome(home);
    this.applyDpr();
    this.invalidate();
  }

  private applyDpr() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2) * this.quality;
    const w = Math.round(this.width * this.dpr), h = Math.round(this.height * this.dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
  }

  // ---------------------------------------------------------------- the frame

  private tick(now: number) {
    this.raf = 0;
    if (this.disposed || this.lost) return;
    const since = now - (this.lastFrame || now), { frame, tiles } = this;
    if (!this.visible || document.hidden) { this.lastFrame = now; return; }
    const animating = this.moving || this.pending || this.crossfade || this.eraFades(now);
    // The living layers alone run at ~30 fps; interaction at full rate. Still camera, tiles arriving: draw at
    // ~15 fps, not on every tile — each frame would take the main thread from the loads themselves (slow devices
    // load the first view faster this way).
    if (!animating && now - this.lastFrame < (tiles.pending > 0 ? 66 : this.alive && !this.dirty ? 31 : 0)) { this.pace.idle += 1; this.next(); return; }
    this.pace.frames += 1;
    if (this.moving && this.lastFrame && since < 200) this.pace.moved(since);
    this.lastFrame = now;
    // (Up to a quarter second: on a slow device the eased zoom still takes its own time, not many times longer.)
    frame.dt = Math.min(250, since);
    const before = this.camera;
    // (The view does not spring back on the frame the map in view has just changed: only once it has stayed a moment
    // — never a pull towards a map that was in view for a frame.)
    this.step(now, frame.dt, this.pending !== null || now - this.focusSince < 100);
    const { x, y, scale } = this.camera;
    // (Also on the frame where a move ends: the camera still changed in it.)
    this.setMoving(this.moving || scale !== before.scale || x !== before.x || y !== before.y);
    const t0 = performance.now();
    // Decoded tiles go to the GPU within a budget per frame: a burst never stalls one frame.
    tiles.moving = this.moving;
    tiles.flushUploads(this.moving ? 3 : Infinity);
    frame.zoomDir = this.lastScale <= 0 ? 0 : scale > this.lastScale * 1.002 ? 1 : scale < this.lastScale * 0.998 ? -1 : 0;
    this.lastScale = scale;
    // (The rubber band's overshoot is only drawn: the camera itself stays at the limit. Not while an era waits:
    // its switch moves the camera itself.)
    if (this.stretch && !this.pending) this.withCamera(this.drawnCamera(), () => this.render(now));
    else this.render(now);
    if (this.pace.slow(performance.now() - t0) && this.quality > 0.5) { this.quality = Math.max(0.5, this.quality - 0.15); this.applyDpr(); }
    this.dirty = false;
    if (!this.residentOnce && tiles.loadedCount > 0 && tiles.pending === 0 && !this.pending) { this.residentOnce = true; this.events.resident?.(); }
    // (A few frames more after a move: the map in view is settled by the rules of a resting view, at once.)
    if (this.moving) this.movedAt = now;
    if (now - this.movedAt < 400 || this.recompose || this.alive || this.pending || tiles.pending > 0 || now < frame.fadingUntil || this.crossfade || this.focusUntold || this.eraFades(now)) this.next();
  }

  private eraFades(now: number) { return this.fromSet !== null && now - this.eraStart < FADE_ERA; }

  render(now: number) {
    const { canvas, frame, scene } = this;
    this.recompose = false;
    frame.now = now;
    this.readMotion();
    if (this.alive) this.time = (now - this.start) / 1000;
    scene.begin(canvas.width, canvas.height, this.time);
    if (this.pending) this.awaitEra(this.pending, now);
    const drawn = this.paint(now);
    if (this.crossfade && !this.compare) this.paintCrossfade(this.crossfade, now);
    this.tiles.endFrame();

    const { width, height, insets: { top, right, bottom, left } } = this, free = [left, top, width - right, height - bottom] as [number, number, number, number];
    const middle = this.middle();
    // The point the reader looks at: where the wheel zoomed (the view's middle only gets there as it zooms), else
    // the middle of the free area.
    const picked = this.picker.pick(drawn, this.lookAt ?? this.unproject(...middle), free, frame.zoomDir, frame.way);
    // Still on "show this map whole" (a page, a click): that map is the one in view, even where a child fills the phone screen.
    const focus = this.maps.get(this.homeId() ?? -1) ?? picked;
    if (focus && focus.id !== this.focusId) this.changeFocus(focus.id, now);
    // The page hears of the map in view once the camera rests — or once it has stayed the same for a moment while
    // a slow glide ends (no title or panel jumping through every level on the way, never a stale one at rest).
    if (this.focusUntold && focus && (!this.moving || now - this.focusSince > FOCUS_TELL)) {
      this.focusUntold = false;
      this.events.focus?.(this.chain(focus.id));
      // The URL follows the map in view even when nothing moved (an era's picture came in).
      this.scheduleSettle();
    }
    this.ground = scene.ground.at(...middle);
    this.lastInfo = { camera: this.camera, width, height, focus, drawn, moving: this.moving, time: this.time, ground: this.ground, room: this.zoomRoom(), free };
    this.events.frame?.(this.lastInfo);
  }

  private readMotion() {
    this.frame.moving = this.moving;
    this.frame.way = this.frame.zoomDir || this.zoomIntent;
  }

  /** An era on its way: its tiles load while the current picture stays; then it cross-fades in. */
  private awaitEra({ set, anchor, since }: NonNullable<Farsight["pending"]>, now: number) {
    const ready = this.inSet(set, () => this.scene.prefetch(this.collect(set)), anchor === null ? [] : chainUp(set, anchor));
    if (ready < 0.9 && now - since <= ERA_WAIT) return;
    this.pending = null;
    this.switchSet(set, anchor, true);
    this.readMotion();
  }

  /** Runs with the camera on the same place in another era's maps. */
  private inSet<T>(set: MapSet, run: () => T, anchors: number[] = []) {
    return this.withCamera(transferCamera(this.camera, this.set, set, [...chainUp(this.set, this.focusId), ...anchors]) ?? this.camera, run);
  }

  private collect(set: MapSet): DrawnList { return collectMaps(this, set, set === this.set ? this.homeId() : null, (map) => this.scene.art.ready(map)); }

  private paint(now: number): DrawnMap[] {
    const { renderer, canvas: { width, height }, fromSet, compare } = this;
    const other = (set: MapSet) => this.inSet(set, () => this.scene.draw(this.collect(set), set));
    if (compare) {
      // The other era on the left of the divider, with the camera on the same place in its maps.
      const split = compare.at * width;
      renderer.clip([0, 0, split, height], height);
      other(compare.left);
      renderer.clip([split, 0, width, height], height);
    } else if (fromSet && this.eraFades(now)) {
      // The old picture stays whole underneath; the new one spreads over it like ink from the middle of the view.
      other(fromSet);
      renderer.setInk(easeInOut(clamp((now - this.eraStart) / FADE_ERA, 0, 1)));
    } else this.fromSet = null;
    const drawn = this.collect(this.set);
    this.scene.draw(drawn, this.set);
    this.scene.drawEffects(drawn);
    renderer.setInk(0);
    if (compare) renderer.clip(null, height);
    return drawn;
  }

  /** The frame before the map in view changed fades out over the new one, laid where its view lies now. */
  private paintCrossfade({ camera, start, width, height }: NonNullable<Farsight["crossfade"]>, now: number) {
    // A fast zoom leaves the old frame behind sooner: never a blown-up picture of it (its words 2× magnified).
    const k = this.camera.scale / camera.scale;
    const alpha = fadeOut(now - start, FOCUS_FADE) * (1 - smoothstep(1.2, 1.7, Math.max(k, 1 / k)));
    if (alpha <= 0.003 || width !== this.width || height !== this.height) { this.crossfade = null; return; }
    const { dpr } = this, [x0, y0] = this.project(...toAtlas(camera, width, height, 0, 0)), [x1, y1] = this.project(...toAtlas(camera, width, height, width, height));
    // Its own edges are soft where it no longer covers the screen (zooming out).
    this.renderer.drawSnapshot([x0 * dpr, y0 * dpr, x1 * dpr, y1 * dpr], alpha, x0 > 0.5 || y0 > 0.5 ? 28 * dpr : 0);
  }

  private changeFocus(id: number, now: number) {
    // The new composition comes in under this very frame, which then fades out.
    // (Not on a device drawing a frame every 180+ ms: a fade over one or two frames only smears both pictures.)
    if (this.focusId >= 0 && !this.options.reducedMotion && !this.compare && !this.fromSet && this.lastInfo && this.frame.dt < SLOW_FRAME) {
      this.renderer.snapshot();
      this.crossfade = { camera: { ...this.camera }, start: now, width: this.width, height: this.height };
    }
    this.focusId = id;
    this.focusUntold = true;
    this.focusSince = now;
    this.recompose = true;
  }
}
