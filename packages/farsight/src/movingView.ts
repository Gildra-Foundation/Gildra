import type { AtlasMap } from "./maps";
import { clamp, easeInOut, flightPath, zoomAt, type Camera } from "./camera";
import { CameraLimits, type Terrain } from "./cameraLimits";
import { rubber } from "./lod";
import { MapView } from "./mapView";
import { gather, MAX_AHEAD, spend, TAU_NOTCH, ZOOM_DONE } from "./motion";
import { chainUp, transferCamera, type MapSet } from "./sets";
import type { EngineOptions } from "./types";

type Flight = { path: ReturnType<typeof flightPath>; start: number; duration: number; after?: () => void };

/**
 * The view as it moves: jumps and flights to a place, the eased zoom of the
 * wheel, buttons and keys, the glide after a drag, the rubber band at a limit
 * and the spring back inside. The gestures write their input here; `step`
 * takes the camera one frame on.
 */
export abstract class MovingView extends MapView {
  readonly limits: CameraLimits;
  flight: Flight | null = null;
  /** The glide after a drag (CSS px per ms). */
  velocity: { x: number; y: number } | null = null;
  /** Zoom still to come, eased in frame by frame around a screen point (wheel, buttons, keys, double click). */
  wheel: { x: number; y: number; log: number; tau: number } | null = null;
  /**
   * Zoom asked for past a limit: a rubber band. `log` (raw, signed) gathers here and shows as a small, ever harder
   * overshoot around the point zoomed at; it springs back once the input stops. Zoom the other way first unwinds it.
   */
  stretch: { log: number; x: number; y: number; at: number } | null = null;
  /** The fingers and the mouse button held on the map. */
  readonly pointers = new Map<number, { x: number; y: number }>();
  /**
   * The atlas point the reader zoomed at (under the cursor; the middle for the buttons and keys): the map in view is
   * the one there, also once the zoom rests — until the view is dragged or flown elsewhere.
   */
  lookAt: [number, number] | null = null;
  /** The way the reader last zoomed (1 in, −1 out; 0 after a drag or a flight): at rest it still counts. */
  zoomIntent = 0;
  /**
   * The last "show this map whole" view: the camera is still there (the reader
   * did not move since), even if the panels around changed size afterwards.
   */
  home: { id: number; camera: Camera; point?: [number, number, number] } | null = null;
  /** The view springs back inside its pin this frame. */
  private springing = false;
  // A saved camera is already settled. Any pan, zoom, resize or jump replaces
  // the camera object and lets the ordinary limits take over again.
  private restored: Camera | null = null;
  get atRestoredView() { return this.camera === this.restored; }
  /** The map a zoom out stops at, shown whole (see detentOut): it becomes the map shown whole once the zoom rests. */
  private detent: number | null = null;
  private detentHome: number | null = null;
  /** The last move was a flight to a place (search, a click on a map), not a drag or wheel. */
  private flown = false;

  constructor(set: MapSet, options: EngineOptions) {
    super(set, options);
    this.limits = new CameraLimits(this, (terrain, x, y) => this.hasGround(terrain, x, y));
  }

  protected abstract hasGround(terrain: Terrain, x: number, y: number): boolean;
  /** Draw a frame soon. */
  abstract invalidate(): void;
  /** The view may come to rest: tell the page once it does. */
  abstract scheduleSettle(): void;
  /** The view starts to move, told at once. */
  abstract markMoving(): void;
  abstract setHover(map: AtlasMap | null): void;
  /** Fades the picture out, runs `change`, fades it back in. */
  protected abstract blink(change: () => void): void;

  get moving() { return Boolean(this.flight || this.velocity || this.wheel || this.pointers.size || this.stretch || this.springing); }
  get focus() { return this.maps.get(this.focusId) ?? null; }
  /** Query-only updates must wait for the destination, even when reduced motion skips the animation. */
  get pendingFlight() { return this.flown; }
  /** True once after a flight to a place. */
  takeFlown() { const value = this.flown; this.flown = false; return value; }

  // ---------------------------------------------------------------- a map shown whole

  atHome(id: number) {
    const h = this.home, c = this.camera;
    if (!h || h.id !== id) return false;
    return Math.abs(c.scale / h.camera.scale - 1) < 0.01 && Math.abs(c.x - h.camera.x) * c.scale < 2 && Math.abs(c.y - h.camera.y) * c.scale < 2;
  }

  /** The map shown whole if the camera is still there (else null). */
  homeId() { return this.home && this.atHome(this.home.id) ? this.home.id : null; }
  /** …and nothing moves it. */
  protected stillHome() { return this.moving ? null : this.homeId(); }

  /** The panels or the window changed size while a map was shown whole: show it whole again. */
  protected refitHome(id: number) {
    if (this.home?.id === id && this.home.point) {
      this.jumpToPoint(id, ...this.home.point);
      return;
    }
    const camera = this.fitMap(id);
    if (!camera) return;
    this.camera = this.limits.limit(camera, undefined, null);
    this.home = { id, camera: this.camera };
    this.scheduleSettle();
  }

  // ---------------------------------------------------------------- going to a place

  /** A new place to go to ends what the reader was doing to the view. */
  private letGo() {
    this.stretch = null;
    this.limits.recentre = true;
    this.lookAt = null;
    this.zoomIntent = 0;
    this.velocity = null;
    this.wheel = null;
  }

  jumpTo(camera: Camera, options?: { restore?: boolean }) {
    this.letGo();
    this.flight = null;
    // On Forward, the previous sheet may still determine the zoom limits.
    this.restored = options?.restore ? { ...camera } : null;
    if (this.restored) this.home = null;
    this.camera = this.restored ?? this.limits.limit(camera, undefined, null);
    this.invalidate();
    this.scheduleSettle();
  }

  flyTo(target: Camera, after?: () => void) {
    this.letGo();
    const to = this.limits.limit(target, undefined, null);
    this.flown = true;
    if (this.options.reducedMotion) { this.jumpTo(to); after?.(); return; }
    if (this.rootAt(this.camera.x, this.camera.y) !== this.rootAt(to.x, to.y)) {
      // Another hierarchy far away: a quick fade instead of flying through the void.
      this.blink(() => { this.jumpTo(to); after?.(); });
      return;
    }
    const path = flightPath(this.camera, to, this.width, this.height);
    this.flight = { path, start: performance.now(), duration: clamp(Math.abs(path.S) * 520, 450, 2400), after };
    this.invalidate();
  }

  flyToMap(id: number, after?: () => void) {
    const camera = this.fitMap(id);
    if (!camera) return;
    this.limits.target = id;
    this.flyTo(camera, after);
    this.home = { id, camera: this.limits.limit(camera, undefined, null) };
  }

  /** Show a map whole at once (a page opening). */
  jumpToMap(id: number) {
    const camera = this.fitMap(id);
    if (!camera) return;
    this.limits.target = id;
    this.jumpTo(camera);
    this.home = { id, camera: this.camera };
  }

  private cameraAt(map: AtlasMap, x: number, y: number, zoom: number) {
    const [ax, ay] = this.mapPoint(map, x, y);
    return this.centredOn(ax, ay, this.fit(this.shownBox(map)).scale * zoom);
  }

  /** Keep the intended zone in front of overlapping neighbours until the reader moves. */
  jumpToPoint(id: number, x: number, y: number, zoom = 1.65) {
    const map = this.maps.get(id);
    if (!map) return;
    this.limits.target = id;
    this.jumpTo(this.cameraAt(map, x, y, zoom));
    this.home = { id, camera: this.camera, point: [x, y, zoom] };
  }

  /** Centre a point of a map with the map shown at least whole. */
  flyToPoint(id: number, x: number, y: number, zoom = 1.6) {
    const map = this.maps.get(id);
    if (!map) return;
    // Clamp the landing against the destination, never the map we are leaving.
    this.limits.target = id;
    this.flyTo(this.cameraAt(map, x, y, zoom));
  }

  /** "Show the map whole": the map in view fitted entirely, on any screen. */
  showWhole() {
    const map = this.focus;
    if (map) this.flyTo(this.fit(this.shownBox(map), 0.05, 1), () => { this.home = { id: map.id, camera: this.camera }; });
  }

  panBy(dx: number, dy: number) {
    this.flyTo({ ...this.camera, x: this.camera.x + dx / this.camera.scale, y: this.camera.y + dy / this.camera.scale });
    this.flown = false;
  }

  /** One level up, like a map's zoom-out button. */
  up() {
    const focus = this.focus;
    if (!focus) return;
    const whole = this.fit(this.shownBox(focus));
    // Zoomed into the focus map: first show it whole; already whole: go to its parent.
    if (this.camera.scale > whole.scale * 1.15 || focus.parent === null) this.flyTo(whole);
    else this.flyToMap(focus.parent);
  }

  /**
   * Another era's maps under the camera: it keeps the place it looks at, anchored on the deepest map of the focus
   * chain that exists then, else on `anchor`'s chain (with `anchorFirst`, on that one first).
   */
  protected moveTo(next: MapSet, anchor: number | null, anchorFirst: boolean) {
    const from = this.set;
    // A map shown whole stays shown whole in the other era (its place and size there may differ).
    const home = this.stillHome();
    const focus = chainUp(from, this.focusId), anchored = anchor !== null ? chainUp(next, anchor) : [];
    const chain = anchorFirst ? [...anchored, ...focus] : [...focus, ...anchored];
    const moved = transferCamera(this.camera, from, next, chain);
    // A flight under way goes on to the same place in the new maps.
    const flight = this.flight;
    const flightTarget = flight ? transferCamera(flight.path.at(1), from, next, chain) : null;
    this.flight = null;
    this.set = next;
    if (moved) this.camera = this.limits.limit(moved);
    else {
      // Nothing in view existed then (a chart of worlds before the second world was found): show that era's top map whole.
      const distance = ({ frame: f }: AtlasMap) => Math.hypot((f[0] + f[2]) / 2 - this.camera.x, (f[1] + f[3]) / 2 - this.camera.y);
      let top: AtlasMap | undefined;
      for (const map of next.maps.values()) if (map.depth === 0 && map.art && (!top || distance(map) < distance(top))) top = map;
      if (top) this.camera = this.limits.limit(this.fit(this.shownBox(top)));
    }
    if (flight && flightTarget) {
      const left = Math.max(200, flight.duration - (performance.now() - flight.start));
      this.flight = { path: flightPath(this.camera, this.limits.limit(flightTarget), this.width, this.height), start: performance.now(), duration: left, after: flight.after };
    }
    if (home !== null && next.maps.has(home)) this.refitHome(home);
    else {
      // The page's map did not exist then (a port before its isle): its nearest ancestor that did, shown whole —
      // not the empty spot where it would be, nor a neighbour that happens to lie there.
      const missing = home ?? (anchor !== null && !next.maps.has(anchor) ? anchor : null);
      const kept = missing !== null ? chainUp(from, missing).find((id) => next.maps.get(id)?.art) : undefined;
      if (kept !== undefined) { this.refitHome(kept); this.focusId = kept; }
    }
    // The anchor is the focus until the next frame finds it again.
    if (!next.maps.has(this.focusId)) this.focusId = chain.find((id) => next.maps.has(id)) ?? -1;
  }

  // ---------------------------------------------------------------- zoom

  /** Zoom by a factor around a screen point (buttons, keys, double click): eased like the wheel, the point held in place. */
  zoomBy(factor: number, sx = this.width / 2, sy = this.height / 2) {
    if (this.options.reducedMotion) { this.jumpTo(this.zoomed(factor, sx, sy)); return; }
    this.flight = null;
    this.velocity = null;
    this.addZoom(Math.log(factor), sx, sy, TAU_NOTCH * 1.15);
  }

  /** The camera zoomed around a screen point, within its limits. */
  zoomed(factor: number, x: number, y: number) {
    return this.limits.limit(zoomAt(this.camera, this.width, this.height, x, y, factor), { x, y });
  }

  /**
   * Adds zoom to what is still to come around a screen point. The total never runs past the zoom limits
   * (nothing left to spend against a wall) nor more than MAX_AHEAD ahead of the camera.
   */
  addZoom(asked: number, x: number, y: number, tau: number) {
    // Back out of an overshoot first (a wheel turned back at the limit).
    const log = this.unwind(asked);
    this.limits.target = null;
    this.limits.recentre = false;
    if (!log) { this.markMoving(); this.invalidate(); return; }
    if (log > 0) this.detent = null;
    let wanted = gather(this.wheel?.log ?? 0, log);
    // A mouse wheel zooming out stops once at each level shown whole on the way (the parent of the map in view, then
    // its parent…): a big notch never skips the continent between a zone and the world.
    if (wanted < 0 && tau >= TAU_NOTCH) wanted = Math.max(wanted, this.detentOut(wanted));
    // What the limits allow from here, around this point.
    const room = Math.log(this.zoomed(Math.exp(wanted > 0 ? MAX_AHEAD : -MAX_AHEAD), x, y).scale / this.camera.scale);
    const left = wanted > 0 ? Math.min(wanted, Math.max(0, room)) : Math.max(wanted, Math.min(0, room));
    // Past the limit: the rest is a rubber band (never a hard stop).
    if (Math.abs(wanted) > Math.abs(left) + 1e-4 && Math.abs(room) < MAX_AHEAD - 1e-3) this.pushStretch(Math.min(Math.abs(log), Math.abs(wanted) - Math.abs(left)) * Math.sign(wanted), x, y);
    this.setHover(null);
    this.markMoving();
    if (Math.abs(left) < ZOOM_DONE) { this.wheel = null; return; }
    this.wheel = { x, y, log: left, tau };
    this.lookAt = this.unproject(x, y);
    this.zoomIntent = Math.sign(left);
    this.invalidate();
  }

  /** The log zoom to the next level shown whole on the way out (≤ 0), or −∞ if `log` crosses none. */
  private detentOut(log: number) {
    const s = this.camera.scale, target = s * Math.exp(log);
    for (const id of chainUp(this.set, this.focusId).slice(1)) {
      const fit = this.fitMap(id)?.scale;
      // (Already at or past that size: look further up.)
      if (!fit || fit >= s * 0.97) continue;
      // (Reaching it — or landing within 3% of it — stops there.)
      if (target > fit * 1.03) return -Infinity;
      // Landing there, that map is the one shown whole — as if flown to (a continent may fill most of its world,
      // yet stopping at its whole size names the continent, not the world).
      this.detent = id;
      return Math.log(fit / s);
    }
    return -Infinity;
  }

  /** Spends zoom the other way on an overshoot first; returns what is left for the camera. */
  unwind(log: number) {
    const st = this.stretch;
    if (!st || !log || Math.sign(log) === Math.sign(st.log)) return log;
    const use = Math.sign(log) * Math.min(Math.abs(log), Math.abs(st.log));
    st.log += use;
    st.at = performance.now();
    if (Math.abs(st.log) < 1e-4) this.stretch = null;
    return log - use;
  }
  pushStretch(excess: number, x: number, y: number) {
    if (this.options.reducedMotion || Math.abs(excess) < 1e-4) return;
    this.stretch = { log: clamp((this.stretch?.log ?? 0) + excess, -0.6, 0.6), x, y, at: performance.now() };
    this.invalidate();
  }
  /** The camera as drawn: the real one, zoomed by the rubber band's overshoot around its point. */
  protected drawnCamera(): Camera {
    const st = this.stretch;
    return st ? zoomAt(this.camera, this.width, this.height, st.x, st.y, Math.exp(rubber(st.log))) : this.camera;
  }

  // ---------------------------------------------------------------- one frame on

  /** Moves the camera by `dt` ms. `held`: not the moment to spring back (an era on its way, the map in view just changed). */
  protected step(now: number, dt: number, held: boolean) {
    if (this.flight) this.stepFlight(this.flight, now);
    if (this.wheel) {
      // Eased zoom: what is left is spent exponentially (the same at any frame rate), the point under the cursor stays put.
      const [log, left] = spend(this.wheel.log, dt, this.wheel.tau);
      this.camera = this.zoomed(Math.exp(log), this.wheel.x, this.wheel.y);
      this.wheel.log = left;
      if (Math.abs(left) < ZOOM_DONE) {
        this.wheel = null;
        // (Named once the view has also settled inside its pin: the map shown whole is where the camera rests.)
        this.detentHome = this.detent;
        this.detent = null;
        this.scheduleSettle();
      }
    }
    if (this.stretch && !this.pointers.size && (!this.wheel || Math.sign(this.wheel.log) !== Math.sign(this.stretch.log)) && now - this.stretch.at > 90) {
      // The rubber band springs back once the input stops (~0.12 s time constant).
      this.stretch.log *= Math.exp(-dt / 120);
      if (Math.abs(this.stretch.log) < 0.003) { this.stretch = null; this.scheduleSettle(); }
    }
    if (!this.pointers.size && !this.velocity) this.limits.frozen = null;
    this.springing = !held && this.springBack(dt);
    if (this.detentHome !== null && !this.springing && !this.wheel && !this.pointers.size && !this.flight) {
      const id = this.detentHome, fit = this.fitMap(id)?.scale;
      this.detentHome = null;
      if (fit && Math.abs(this.camera.scale / fit - 1) < 0.02) { this.home = { id, camera: { ...this.camera } }; this.invalidate(); }
    }
    if (this.velocity) this.glide(this.velocity, dt);
  }

  private stepFlight(flight: Flight, now: number) {
    const t = clamp((now - flight.start) / flight.duration, 0, 1);
    this.camera = flight.path.at(easeInOut(t));
    if (t < 1) return;
    this.flight = null;
    this.camera = this.limits.limit(this.camera, undefined, null);
    flight.after?.();
    this.scheduleSettle();
  }

  private glide({ x: vx, y: vy }: { x: number; y: number }, dt: number) {
    const { x, y, scale } = this.camera;
    const free = { scale, x: x - (vx * dt) / scale, y: y - (vy * dt) / scale };
    this.camera = this.limits.limit(free, undefined, this.camera, "centre");
    // Glide like a native map: a long, soft stop (~0.4 s time constant); it stops at the edge of the map (no sliding
    // along a wall into the void).
    const decay = Math.exp(-dt / 400);
    const go = (v: number, k: "x" | "y") => (Math.abs(this.camera[k] - free[k]) * this.camera.scale > 0.01 ? 0 : v * decay);
    this.velocity = { x: go(vx, "x"), y: go(vy, "y") };
    if (Math.hypot(this.velocity.x, this.velocity.y) < 0.02) { this.velocity = null; this.scheduleSettle(); }
  }

  /** At rest off its pin (a drag past the edge, a place newly in view): the view springs inside (~0.07 s time constant). Returns whether it moved. */
  private springBack(dt: number) {
    if (this.atRestoredView || this.flight || this.wheel || this.pointers.size) return false;
    const off = this.limits.pinOff(this.camera);
    if (!off || (!off.x && !off.y)) return false;
    const { x, y, scale } = this.camera;
    const near = Math.hypot(off.x, off.y) * scale < 1;
    const k = near || this.options.reducedMotion ? 1 : 1 - Math.exp(-dt / 55);
    this.camera = { scale, x: x - off.x * k, y: y - off.y * k };
    if (k === 1) this.scheduleSettle();
    return true;
  }
}
