import type { FocusEvent, KeyboardEvent, PointerEvent } from "react";
import { requestJson } from "@/lib/client/request";
import { createZamViewer, waitForZamViewer, wakeViewerLoop, ZAM_CONTENT_PATH, type WowViewer } from "./zamModelViewer";
import { resizeViewer } from "./transmog/viewer";

/** One 3D stage of the site: opens the Wowhead viewer in a host element and moves its camera by buttons, keys and touch. */
type ModelCamera = { distance: number; zenith: number; azimuth: number };
/** The opening camera: `fill` is the share of the height the body takes, stages narrower than `minAspect` step back. */
export type ModelFrame = { base: ModelCamera; fill: number; minAspect: number };
type Renderer = NonNullable<WowViewer["renderer"]>;
type CharacterOption = { optionId: number; choiceId: number };
type WheelEventOfViewer = { originalEvent?: WheelEvent };

const ROTATE_STEP = Math.PI / 8;

/**
 * Shows the whole body of any race. The viewer looks at the model's centre (`translationFromModel`, half its
 * height below the origin) with a vertical field of view, so the distance follows the model's height.
 */
export function homeCamera(renderer: Pick<Renderer, "fov" | "translationFromModel">, aspect: number, { base, fill, minAspect }: ModelFrame): ModelCamera {
  const centre = Math.abs(Number(renderer.translationFromModel?.[1] ?? 0));
  if (!Number.isFinite(centre) || centre < 0.2 || centre > 10) return base;
  const fov = ((renderer.fov ?? 30) * Math.PI) / 180;
  return { ...base, distance: (centre * 2) / (2 * Math.tan(fov / 2) * fill) * Math.max(1, minAspect / Math.max(0.2, aspect)) };
}

/** Face, hair and skin of a character model: the known ones of `chosen`, else the first choice of everything. */
export async function characterOptions(modelId: number, { contentPath = ZAM_CONTENT_PATH, chosen, signal }: { contentPath?: string; chosen?: readonly CharacterOption[]; signal?: AbortSignal } = {}) {
  const { Options } = await requestJson<{ Options: Array<{ Id: number; Choices: Array<{ Id: number }> }> }>(`${contentPath}meta/charactercustomization/${modelId}.json`, { signal, timeoutMs: 60_000 });
  const known = chosen?.filter(({ optionId, choiceId }) => Options.some((option) => option.Id === optionId && option.Choices.some((choice) => choice.Id === choiceId)));
  return known?.length ? known : Options.filter((option) => option.Choices.length > 0).map((option) => ({ optionId: option.Id, choiceId: option.Choices[0].Id }));
}

export const aspectOf = (host: HTMLElement) => Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight);

export class ModelStage {
  viewer: WowViewer | null = null;
  private home: ModelCamera | null = null;
  private engaged = false;
  private touched = false;
  private pinch = 0;
  private readonly pointers = new Map<number, { x: number; y: number }>();
  private readonly controls: { zoomMin: number; zoomMax: number; zoomStep: number; zoomInKeys: string[]; zoomOutKeys: string[] };

  constructor(controls: ModelStage["controls"]) { this.controls = controls; }

  /** Resolves when the model is drawn; never after `isCancelled`. Without a `frame` the viewer's own camera is home. */
  async open(host: HTMLElement, model: Record<string, unknown>, { frame, ...wait }: { frame?: ModelFrame | ModelCamera; isCancelled: () => boolean; quietMs?: number; onProgress?: (fraction: number) => void }) {
    const viewer = createZamViewer(host, { hd: true, ...model });
    this.viewer = viewer;
    await waitForZamViewer(viewer, wait);
    const renderer = viewer.renderer;
    if (wait.isCancelled() || !renderer) return;
    if (frame) Object.assign(renderer, "base" in frame ? homeCamera(renderer, aspectOf(host), frame) : frame);
    this.home = { distance: renderer.distance, zenith: renderer.zenith, azimuth: renderer.azimuth };
  }

  close(host: HTMLElement) {
    this.viewer?.destroy?.();
    this.viewer = this.home = null;
    this.touched = false;
    host.replaceChildren();
  }

  /** The drawing buffer follows the host; with a `frame` the camera keeps the body as large in it. */
  resize(host: HTMLElement, frame?: ModelFrame) {
    const renderer = this.viewer?.renderer, { clientWidth: width, clientHeight: height } = host;
    if (frame && renderer && this.home && width && height) {
      const next = homeCamera(renderer, width / height, frame);
      renderer.distance *= next.distance / this.home.distance;
      this.home = next;
    }
    resizeViewer(this.viewer, width, height);
  }

  private move(change: (renderer: Renderer, home: ModelCamera) => void) {
    this.touched = true;
    if (!this.viewer?.renderer || !this.home) return;
    change(this.viewer.renderer, this.home);
    wakeViewerLoop(this.viewer);
  }
  /** The turntable: turns the model only until the reader takes it over. */
  spin(radians: number) { if (!this.touched && this.viewer?.renderer) this.viewer.renderer.azimuth += radians; }
  takeOver = () => { this.touched = true; };
  rotate = (direction: 1 | -1) => this.move((renderer) => { renderer.azimuth += direction * ROTATE_STEP; });
  private scale = (factor: number) => this.move((renderer, home) => {
    renderer.distance = Math.min(home.distance * this.controls.zoomMax, Math.max(home.distance * this.controls.zoomMin, renderer.distance * factor));
  });
  zoom = (direction: "in" | "out") => this.scale(direction === "in" ? 1 / this.controls.zoomStep : this.controls.zoomStep);
  reset = () => this.move((renderer, home) => {
    Object.assign(renderer, home);
    if (renderer.zoom) renderer.zoom.target = renderer.zoom.current = 1;
  });

  /** For the focusable frame around the model; keys of the controls inside it are theirs. */
  onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!this.home || event.target !== event.currentTarget) return;
    const { zoomInKeys, zoomOutKeys } = this.controls;
    if (event.key === "ArrowLeft") this.rotate(-1);
    else if (event.key === "ArrowRight") this.rotate(1);
    else if (zoomInKeys.includes(event.key)) this.zoom("in");
    else if (zoomOutKeys.includes(event.key)) this.zoom("out");
    else if (event.key === "Home") this.reset();
    else return;
    event.preventDefault();
  };

  /** The wheel zooms once the reader has grabbed the model (or holds Ctrl); otherwise it scrolls the page. */
  wheelZooms = ({ originalEvent }: WheelEventOfViewer) => Boolean(this.engaged || originalEvent?.ctrlKey || originalEvent?.metaKey);
  readonly grab = {
    onPointerDown: () => { this.engaged = true; },
    onPointerLeave: () => { this.engaged = false; },
    onBlur: (event: FocusEvent<HTMLElement>) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) this.engaged = false; },
  };

  private spread() {
    const [a, b] = [...this.pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }
  private endTouch = (event: PointerEvent<HTMLElement>) => {
    this.pointers.delete(event.pointerId);
    this.pinch = this.spread();
  };
  /** For the shield over the model: vertical swipes scroll the page, horizontal drags turn it, two fingers zoom. */
  readonly touch = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      this.pinch = this.spread();
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const previous = this.pointers.get(event.pointerId);
      if (!previous) return;
      this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (this.pointers.size >= 2) {
        const now = this.spread();
        if (this.pinch && now) this.scale(this.pinch / now);
        this.pinch = now;
        return;
      }
      const turn = ((event.clientX - previous.x) / Math.max(1, event.currentTarget.clientWidth)) * Math.PI * 2;
      this.move((renderer) => { renderer.azimuth -= turn; });
    },
    onPointerUp: this.endTouch,
    onPointerCancel: this.endTouch,
  };
}
