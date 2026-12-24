import type { AtlasMap } from "@/lib/wow/worldMap/bundle";
import { clamp, zoomAt, type Camera } from "./camera";
import { wheelKind } from "./input";
import { TAU_NOTCH, TAU_SMOOTH, wheelLog } from "./motion";
import type { MovingView } from "./movingView";
import { chainUp } from "./sets";

/** How far past its edge a dragged map follows the pointer at most (CSS px, the rubber band's reach). */
const PAN_RUBBER = 64;
/** An arrow key pans this far (CSS px). */
const KEY_PAN = 140;

type Spot = [number, number];
type Host = MovingView & {
  /** The child map the reader would open by clicking at a screen point. */
  drillTarget(x: number, y: number): AtlasMap | null;
  /** A tap that opens nothing. */
  tapBackground(): void;
};

/** The speed of the last ~90 ms of a drag (CSS px per ms, capped), or null when the pointer had stopped. */
export function throwSpeed(samples: Array<{ t: number; x: number; y: number }>, now: number) {
  const recent = samples.filter((s) => now - s.t < 100);
  if (recent.length < 2) return null;
  const a = recent[0], b = recent[recent.length - 1], dt = Math.max(8, b.t - a.t);
  const x = (b.x - a.x) / dt, y = (b.y - a.y) / dt;
  return Math.hypot(x, y) > 0.15 ? { x: clamp(x, -4, 4), y: clamp(y, -4, 4) } : null;
}

/** Where a drag past the edge shows: it follows ever harder, never further than the band's reach. */
export const dragBand = (px: number) => Math.sign(px) * PAN_RUBBER * (1 - Math.exp(-Math.abs(px) / PAN_RUBBER));

/** What the reader does on the map's surface — pointer, pinch, wheel and trackpad, double click or tap, keys — as moves of the view. */
export class MapGestures {
  private readonly view: Host;
  private readonly el: HTMLElement;
  private readonly off = new AbortController();
  private gesture: { moved: number; start: Spot; samples: Array<{ t: number; x: number; y: number }> } | null = null;
  /** A drag: where the pointer would have taken the camera, and the camera when it started. */
  private raw: Camera | null = null;
  private base: Camera;
  private lastTap: { t: number; x: number; y: number } | null = null;
  private clickTimer = 0;

  constructor(view: Host, el: HTMLElement) {
    this.view = view;
    this.el = el;
    this.base = view.camera;
    const { signal } = this.off;
    el.addEventListener("pointerdown", (event) => this.press(event), { signal });
    el.addEventListener("pointermove", (event) => this.move(event), { signal });
    el.addEventListener("pointerup", (event) => this.release(event), { signal });
    el.addEventListener("pointercancel", (event) => this.release(event), { signal });
    el.addEventListener("pointerleave", (event) => { if (event.pointerType === "mouse" && !view.pointers.size) view.setHover(null); }, { signal });
    el.addEventListener("wheel", (event) => this.wheel(event), { signal, passive: false });
    el.addEventListener("dblclick", (event) => {
      if (onPanel(event)) return;
      event.preventDefault();
      window.clearTimeout(this.clickTimer);
      view.zoomBy(event.shiftKey ? 0.5 : 2, ...this.spot(event));
    }, { signal });
    el.addEventListener("contextmenu", (event) => {
      if (onPanel(event)) return;
      event.preventDefault();
      view.up();
    }, { signal });
    el.addEventListener("keydown", (event) => this.key(event), { signal });
  }

  dispose() {
    this.off.abort();
    window.clearTimeout(this.clickTimer);
  }

  private spot(event: { clientX: number; clientY: number }): Spot {
    const rect = this.el.getBoundingClientRect();
    return [event.clientX - rect.left, event.clientY - rect.top];
  }

  // A press on a marker may still become a drag; the pointer is captured only once it moves,
  // so a plain tap stays a click on the marker.
  private press(event: PointerEvent) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    const { view } = this, [x, y] = this.spot(event);
    view.pointers.set(event.pointerId, { x, y });
    view.flight = null;
    view.takeFlown();
    view.velocity = null;
    view.wheel = null;
    this.start();
    view.invalidate();
  }

  /** A finger more or less: the gesture goes on from here. */
  private start() {
    const { view } = this;
    // (A drag measures its overshoot from where it starts, against the pin it starts with.)
    this.raw = null;
    this.base = { ...view.camera };
    view.limits.target = null;
    const ids = chainUp(view.set, view.focusId);
    view.limits.frozen = ids.length ? ids : null;
    const [x, y] = this.centroid();
    this.gesture = { moved: view.pointers.size > 1 ? 99 : this.gesture?.moved ?? 0, start: this.gesture?.start ?? [x, y], samples: [{ t: performance.now(), x, y }] };
  }

  private move(event: PointerEvent) {
    const { view } = this, [x, y] = this.spot(event);
    const pointer = view.pointers.get(event.pointerId);
    if (!pointer) {
      // No names while the view moves under a resting pointer: they come back once it settles.
      if (event.pointerType === "mouse") view.setHover(view.moving || onPanel(event) ? null : view.drillTarget(x, y));
      return;
    }
    const before = this.centroid(), spread = this.spread();
    pointer.x = x;
    pointer.y = y;
    const g = this.gesture;
    if (!g) return;
    const at = this.centroid();
    const dx = (at[0] - before[0]) / view.camera.scale, dy = (at[1] - before[1]) / view.camera.scale;
    if (view.pointers.size >= 2 && spread > 0) this.pinch(dx, dy, at, this.spread() / spread);
    else this.drag(dx, dy);
    view.markMoving();
    g.moved = Math.max(g.moved, Math.hypot(at[0] - g.start[0], at[1] - g.start[1]));
    g.samples.push({ t: performance.now(), x: at[0], y: at[1] });
    if (g.samples.length > 8) g.samples.shift();
    if (g.moved > 4) {
      view.lookAt = null;
      view.zoomIntent = 0;
      if (!this.el.hasPointerCapture(event.pointerId)) { try { this.el.setPointerCapture(event.pointerId); } catch { /* pointer already gone */ } }
      view.setHover(null);
    }
    view.invalidate();
  }

  /**
   * The map follows the pointer up to its edge, then only a little further, ever harder (a rubber band
   * it springs back from) — never dragged off the stage.
   */
  private drag(dx: number, dy: number) {
    const { limits, camera: { scale } } = this.view;
    const raw = this.raw ??= { ...this.view.camera };
    raw.x -= dx;
    raw.y -= dy;
    const hard = limits.limit(raw, undefined, this.base, "centre");
    limits.recentre = true;
    const next = { ...hard, x: hard.x + dragBand((raw.x - hard.x) * scale) / scale, y: hard.y + dragBand((raw.y - hard.y) * scale) / scale };
    // Never past the band's reach from where the drag started, whatever the pin's own sums say.
    const off = limits.pinOff(next, "centre"), from = limits.pinOff(this.base, "centre");
    if (off && from) {
      for (const k of ["x", "y"] as const) {
        const most = (Math.abs(from[k]) * scale + PAN_RUBBER) / scale;
        if (Math.abs(off[k]) > most) next[k] -= off[k] - Math.sign(off[k]) * most;
      }
    }
    this.view.camera = next;
  }

  /** Zoom around the fingers' midpoint by the change of their spread (no rotation). */
  private pinch(dx: number, dy: number, [x, y]: Spot, factor: number) {
    const { view } = this;
    view.limits.recentre = false;
    // (Pinching back out of an overshoot first unwinds it.)
    const log = view.unwind(Math.log(factor));
    const wanted = zoomAt({ ...view.camera, x: view.camera.x - dx, y: view.camera.y - dy }, view.width, view.height, x, y, Math.exp(log));
    const limited = view.limits.limit(wanted, { x, y });
    // Fingers pinching past a limit: a rubber band, as on a native map.
    view.pushStretch(Math.log(wanted.scale / limited.scale), x, y);
    view.camera = limited;
  }

  private release(event: PointerEvent) {
    const { view } = this;
    if (!view.pointers.has(event.pointerId)) return;
    const g = this.gesture, wasPinch = view.pointers.size > 1;
    view.pointers.delete(event.pointerId);
    if (view.pointers.size > 0) { this.start(); return; }
    this.gesture = null;
    if (!g) return;
    if (g.moved <= 5 && !wasPinch && event.type === "pointerup") {
      if (!onPanel(event)) this.tap(...this.spot(event), event.pointerType !== "mouse");
    } else if (!view.options.reducedMotion && !wasPinch) {
      // Inertia: the map keeps gliding.
      view.velocity = throwSpeed(g.samples, performance.now());
    }
    view.scheduleSettle();
    view.invalidate();
  }

  private tap(x: number, y: number, touch: boolean) {
    const now = performance.now();
    window.clearTimeout(this.clickTimer);
    // A second tap close by: zoom in there (a touch screen has no double click).
    if (touch && this.lastTap && now - this.lastTap.t < 320 && Math.hypot(x - this.lastTap.x, y - this.lastTap.y) < 36) {
      this.lastTap = null;
      this.view.zoomBy(2, x, y);
      return;
    }
    this.lastTap = { t: now, x, y };
    const target = this.view.drillTarget(x, y);
    if (!target) { this.view.tapBackground(); return; }
    // Wait for a possible double click or tap before flying in.
    this.clickTimer = window.setTimeout(() => this.view.flyToMap(target.id), touch ? 280 : 230);
  }

  private wheel(event: WheelEvent) {
    if (onPanel(event, "[data-map-ui-scroll]")) return;
    event.preventDefault();
    const { view } = this, [x, y] = this.spot(event);
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? view.height : 1;
    const kind = wheelKind(event.deltaMode, event.deltaX, event.deltaY, event.ctrlKey);
    const log = wheelLog(kind, event.deltaY * unit);
    view.flight = null;
    view.velocity = null;
    if (view.options.reducedMotion) {
      view.wheel = null;
      view.camera = view.zoomed(Math.exp(log), x, y);
      view.scheduleSettle();
      view.invalidate();
      return;
    }
    // A mouse wheel glides (~1.3× a notch); a trackpad or pinch, smooth by itself, is followed closely.
    view.addZoom(log, x, y, kind === "notch" ? TAU_NOTCH : TAU_SMOOTH);
  }

  private key(event: KeyboardEvent) {
    if (event.target !== this.el || event.metaKey || event.ctrlKey || event.altKey) return;
    if (!this.runKey(event.key)) return;
    event.preventDefault();
  }

  private runKey(key: string) {
    const { view } = this;
    switch (key) {
      case "ArrowLeft": view.panBy(-KEY_PAN, 0); return true;
      case "ArrowRight": view.panBy(KEY_PAN, 0); return true;
      case "ArrowUp": view.panBy(0, -KEY_PAN); return true;
      case "ArrowDown": view.panBy(0, KEY_PAN); return true;
      case "+": case "=": case "PageUp": view.zoomBy(1.6); return true;
      case "-": case "_": case "PageDown": view.zoomBy(1 / 1.6); return true;
      case "Backspace": view.up(); return true;
      case "Home": {
        for (const map of view.maps.values()) if (map.depth === 0) { view.flyToMap(map.id); break; }
        return true;
      }
      default: return false;
    }
  }

  /** The middle of the fingers, and how far apart two of them are. */
  private centroid(): Spot {
    let x = 0, y = 0;
    for (const p of this.view.pointers.values()) { x += p.x; y += p.y; }
    const n = Math.max(1, this.view.pointers.size);
    return [x / n, y / n];
  }
  private spread() {
    const [a, b] = this.view.pointers.values();
    return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }
}

/** The event is on a panel or a marker over the map, not on the map itself. */
const onPanel = (event: Event, panel = "[data-map-ui]") => Boolean((event.target as HTMLElement).closest(panel));
