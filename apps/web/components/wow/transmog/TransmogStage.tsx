"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from "react";
import { lessMotion } from "@gildra/atlas-ui/motionPreference";
import { aspectOf, characterOptions, ModelStage, type ModelFrame } from "@/lib/wow/modelStage";
import { loadZamViewerScript, prepareZamViewer, waitForZamQuiet, webglAvailable, ZAM_MODEL_TYPE, type WowViewer } from "@/lib/wow/zamModelViewer";
import type { BackgroundDef } from "@/lib/wow/transmog/model";
import { captureViewer, clearViewerSlots, pauseViewer, setViewerBackground, setViewerItems, setViewerPose, type ViewerItem } from "@/lib/wow/transmog/viewer";
import { stageBackgroundURL } from "@/lib/wow/transmog/compose";
import styles from "./transmog.module.css";

export type StageStatus = "idle" | "loading" | "ready" | "error" | "unsupported";
export type StageHandle = {
  capture: (width: number, height: number) => Promise<HTMLImageElement>;
  rotate: (direction: 1 | -1) => void;
  zoom: (direction: "in" | "out") => void;
  resetCamera: () => void;
  retry: () => void;
};

/** The whole body of any race (a Gnome and a Tauren alike); narrow frames step back a little for weapons and shoulders. */
const FRAME: ModelFrame = { base: { distance: 6.6, zenith: 1.55, azimuth: -1.57 }, fill: 0.66, minAspect: 0.8 };
const newStage = () => new ModelStage({ zoomMin: 0.35, zoomMax: 2.2, zoomStep: 1.15, zoomInKeys: ["ArrowUp", "+", "="], zoomOutKeys: ["ArrowDown", "-"] });

type Props = {
  ref?: Ref<StageHandle>;
  requested: boolean;
  modelId: number;
  /** Desired viewer slot → ItemDisplayInfoID; slots not listed are bare. */
  items: Map<number, number>;
  pose: string;
  paused: boolean;
  aspect: number;
  background: BackgroundDef;
  brightness: number;
  contrast: number;
  shadow: number;
  label: string;
  /** Picture of this outfit shown until the 3D model is ready (same camera and frame). */
  poster?: string | null;
  onStatus: (status: StageStatus, progress: number) => void;
  /** True while swapped items are still downloading, false once the model is quiet. */
  onBusy?: (busy: boolean) => void;
  children?: React.ReactNode;
};

/**
 * The 3D stage: the Wowhead character viewer on a preview of the export
 * background. The mannequin loads once per race/body; items, pose and frame
 * changes are applied to the live model without reloading it.
 */
export function TransmogStage({ ref, requested, modelId, items, pose, paused, aspect, background, brightness, contrast, shadow, label, poster, onStatus, onBusy, children }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [stage] = useState(newStage);
  const appliedRef = useRef<Map<number, number>>(new Map());
  const itemsRef = useRef(items);
  const capturingRef = useRef(false);
  const [status, setStatus] = useState<StageStatus>("idle");
  const [attempt, setAttempt] = useState(0);
  const onBusyRef = useRef(onBusy);
  useEffect(() => { itemsRef.current = items; }, [items]);
  useEffect(() => { onBusyRef.current = onBusy; }, [onBusy]);

  const report = useCallback((next: StageStatus, progress = 0) => {
    setStatus(next);
    onStatus(next, progress);
  }, [onStatus]);

  // Load (or reload on race/body change) the mannequin with the current items.
  useEffect(() => {
    if (!requested) return;
    const host = hostRef.current;
    if (!host) return;
    if (!webglAvailable()) {
      report("unsupported");
      return;
    }
    let cancelled = false;
    const controller = new AbortController();
    host.replaceChildren();
    report("loading");
    const boot = async () => {
      await prepareZamViewer();
      const [options] = await Promise.all([characterOptions(modelId, { signal: controller.signal }), loadZamViewerScript()]);
      if (cancelled) return;
      const initial = [...itemsRef.current.entries()];
      await stage.open(host, {
        aspect: Math.max(0.2, aspectOf(host)),
        models: { id: modelId, type: ZAM_MODEL_TYPE.character },
        charCustomization: { options },
        items: initial.map(([slot, display]) => [slot, display]),
        wheelEventValidation: (event: { originalEvent?: WheelEvent }) => stage.wheelZooms(event) || Boolean(rootRef.current?.contains(document.activeElement)),
      }, { frame: FRAME, isCancelled: () => cancelled, onProgress: (fraction) => { if (!cancelled) onStatus("loading", Math.round(fraction * 100)); } });
      if (cancelled) return;
      appliedRef.current = new Map(initial);
      stage.resize(host);
      if (process.env.NODE_ENV !== "production") (window as unknown as { __transmogViewer?: WowViewer | null }).__transmogViewer = stage.viewer;
      report("ready");
    };
    // Bound the entire boot, including script and customization requests before the renderer starts.
    const timeout = window.setTimeout(() => {
      cancelled = true;
      controller.abort();
      stage.close(host);
      report("error");
    }, 60_000);
    boot().catch(() => { if (!cancelled) report("error"); })
      .finally(() => window.clearTimeout(timeout));
    return () => {
      window.clearTimeout(timeout);
      cancelled = true;
      controller.abort();
      stage.close(host);
      appliedRef.current = new Map();
    };
  }, [attempt, modelId, onStatus, report, requested, stage]);

  // Swap only what changed: cleared slots first, then new displays.
  useEffect(() => {
    if (status !== "ready") return;
    const { viewer } = stage;
    const applied = appliedRef.current;
    const removed = [...applied.keys()].filter((slot) => !items.has(slot));
    const changed: ViewerItem[] = [...items.entries()].filter(([slot, display]) => applied.get(slot) !== display).map(([slot, display]) => ({ slot, display }));
    if (removed.length) clearViewerSlots(viewer, removed);
    if (changed.length) setViewerItems(viewer, changed);
    appliedRef.current = new Map(items);
    // A newer change cancels the wait of the previous one, so every change ends with busy(false).
    if (!changed.length) { onBusyRef.current?.(false); return; }
    let cancelled = false;
    onBusyRef.current?.(true);
    void waitForZamQuiet({ isCancelled: () => cancelled }).then(() => { if (!cancelled) onBusyRef.current?.(false); });
    return () => { cancelled = true; };
  }, [items, stage, status]);

  useEffect(() => {
    if (status === "ready") setViewerPose(stage.viewer, pose);
  }, [pose, stage, status]);

  useEffect(() => {
    if (status !== "ready") return;
    const apply = () => pauseViewer(stage.viewer, paused || lessMotion());
    apply();
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    query.addEventListener("change", apply);
    const observer = new MutationObserver(apply);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
    return () => { query.removeEventListener("change", apply); observer.disconnect(); };
  }, [paused, stage, status]);

  // Keep the drawing buffer the size of the stage (format changes, layout).
  useEffect(() => {
    const host = hostRef.current;
    if (!host || status !== "ready") return;
    const observer = new ResizeObserver(() => { if (!capturingRef.current) stage.resize(host); });
    observer.observe(host);
    stage.resize(host);
    return () => observer.disconnect();
  }, [aspect, stage, status]);

  // The preview background lives inside WebGL (see stageBackgroundURL); it is
  // repainted for the stage size, debounced while the layout settles.
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const observer = new ResizeObserver(() => {
      if (!capturingRef.current) setStageSize({ width: host.clientWidth, height: host.clientHeight });
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (status !== "ready" || !stageSize.width || !stageSize.height) return;
    if (background.kind === "transparent") {
      setViewerBackground(stage.viewer, null);
      return;
    }
    let cancelled = false;
    let url: string | null = null;
    const timer = window.setTimeout(() => {
      stageBackgroundURL(background, stageSize.width, stageSize.height, shadow).then((made) => {
        url = made;
        if (cancelled) return URL.revokeObjectURL(made);
        setViewerBackground(stage.viewer, made);
      }).catch(() => setViewerBackground(stage.viewer, null));
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      // The viewer has decoded the image into a texture by the next change.
      if (url) { const stale = url; window.setTimeout(() => URL.revokeObjectURL(stale), 4_000); }
    };
  }, [background, shadow, stage, stageSize, status]);

  useImperativeHandle(ref, () => ({
    capture: async (width, height) => {
      // The viewer pins its container height while it renders at export size;
      // the stage must not answer that with a resize of its own.
      capturingRef.current = true;
      try {
        return await captureViewer(stage.viewer, width, height);
      } finally {
        capturingRef.current = false;
        const host = hostRef.current;
        if (host) stage.resize(host);
      }
    },
    rotate: stage.rotate, zoom: stage.zoom, resetCamera: stage.reset, retry: () => setAttempt((value) => value + 1),
  }), [stage]);

  const backgroundStyle: CSSProperties = background.kind === "color" ? { background: background.color }
    : background.kind === "gradient" ? { background: `linear-gradient(${background.angle}deg, ${background.stops[0]}, ${background.stops[1]})` }
      : background.kind === "scene" ? { backgroundImage: `url(${background.src})`, backgroundPosition: background.position }
        : {};

  return (
    <div
      ref={rootRef}
      className={styles.stage}
      style={{ aspectRatio: String(aspect), "--stage-brightness": brightness, "--stage-contrast": contrast, "--stage-shadow": shadow } as CSSProperties}
      data-stage-state={status}
      data-background={background.kind}
      role="group"
      aria-label={label}
      tabIndex={status === "ready" ? 0 : -1}
      onKeyDown={stage.onKeyDown}
      {...stage.grab}
    >
      <div className={styles.stageBackground} style={backgroundStyle} aria-hidden="true" />
      {background.kind === "scene" ? <div className={styles.stageVignette} aria-hidden="true" /> : null}
      <div className={styles.stageShadow} aria-hidden="true" />
      {poster ? <img className={styles.poster} src={poster} alt={label} aria-hidden={status === "ready"} fetchPriority="high" decoding="async" data-poster-hidden={status === "ready" || undefined} /> : null}
      <div ref={hostRef} className={styles.stageHost} role="img" aria-label={label} aria-hidden={status !== "ready"} data-host-ready={status === "ready" || undefined} />
      {status === "ready" ? (
        <div className={styles.touchShield} aria-hidden="true" {...stage.touch} />
      ) : null}
      {children}
    </div>
  );
}
