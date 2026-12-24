"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { LocateFixed, RotateCcw, RotateCw, ZoomIn, ZoomOut } from "lucide-react";
import { lessMotion } from "@gildra/atlas-ui/motionPreference";
import { useMediaQuery } from "@/lib/client/useMediaQuery";
import { characterOptions, ModelStage } from "@/lib/wow/modelStage";
import { pauseViewer } from "@/lib/wow/transmog/viewer";
import { loadZamViewerScript, prepareZamViewer, webglAvailable, ZAM_MODEL_TYPE } from "@/lib/wow/zamModelViewer";
import { libraryModelCopy as copy } from "./libraryModelCopy";
import styles from "./libraryModel.module.css";

export type LibraryModelSubject =
  | { kind: "mount"; displays: number[] }
  | { kind: "set"; items: Array<[slot: number, displayId: number]> };

type Props = {
  subject: LibraryModelSubject;
  name: string;
  lang: "en" | "ru";
  /** 2D picture shown without WebGL or when the model fails. */
  fallbackImage?: string;
  /** Built-in rotate/zoom/reset buttons; off when the page draws its own. */
  controls?: boolean;
  /** Load as soon as the slot nears the viewport; otherwise wait for a click (heavy models). */
  autoLoad?: boolean;
  /** Download size shown on the click-to-load button. */
  loadHint?: string;
};

type Status = "idle" | "loading" | "ready" | "error" | "unsupported";

/** Human ChrModel ids of the Wowhead viewer: the mannequin for armor sets. */
const MANNEQUIN = { male: 1, female: 2 } as const;
const SET_CAMERA = { distance: 4.75, zenith: 1.55, azimuth: -1.57 };
const AUTO_ROTATE_RADIANS_PER_SECOND = 0.25;
const never = () => () => undefined;
const newStage = () => new ModelStage({ zoomMin: 0.45, zoomMax: 2, zoomStep: 1.18, zoomInKeys: ["ArrowUp"], zoomOutKeys: ["ArrowDown"] });

export function LibraryModelViewer({ subject, name, lang, fallbackImage, controls = true, autoLoad = true, loadHint }: Props) {
  const text = copy[lang];
  const rootRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const [stage] = useState(newStage);
  const [nearViewport, setNearViewport] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [attempt, setAttempt] = useState(0);
  const [mannequin, setMannequin] = useState<keyof typeof MANNEQUIN>("male");
  const [variant, setVariant] = useState(0);
  const [requested, setRequested] = useState(autoLoad);
  const [progress, setProgress] = useState(0);
  const coarse = useMediaQuery("(pointer: coarse)");
  // A click on the server-rendered button before hydration would be lost.
  const hydrated = useSyncExternalStore(never, () => true, () => false);
  const subjectKey = JSON.stringify(subject);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (!("IntersectionObserver" in window)) {
      setNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      setNearViewport(true);
    }, { rootMargin: "200px 0px" });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!nearViewport || !requested) return;
    const host = hostRef.current;
    if (!host) return;
    if (!webglAvailable()) {
      setStatus("unsupported");
      return;
    }
    let cancelled = false;
    host.replaceChildren();
    setStatus("loading");
    setProgress(0);
    const parsed = JSON.parse(subjectKey) as LibraryModelSubject;

    const boot = async () => {
      await prepareZamViewer();
      const model = async () => {
        if (parsed.kind === "mount") return { models: { id: parsed.displays[variant] ?? parsed.displays[0], type: ZAM_MODEL_TYPE.npc } };
        const modelId = MANNEQUIN[mannequin];
        return {
          models: { id: modelId, type: ZAM_MODEL_TYPE.character },
          charCustomization: { options: await characterOptions(modelId) },
          items: parsed.items.map((item) => [...item]),
        };
      };
      const [options] = await Promise.all([model(), loadZamViewerScript()]);
      if (cancelled) return;
      await stage.open(host, {
        aspect: 1,
        ...options,
        // The viewer swallows wheel events; zoom only once the reader focused the model or holds Ctrl.
        wheelEventValidation: (event: { originalEvent?: WheelEvent }) =>
          stage.wheelZooms(event) || Boolean(rootRef.current?.contains(document.activeElement)),
      }, { frame: parsed.kind === "set" ? SET_CAMERA : undefined, isCancelled: () => cancelled, onProgress: (fraction) => setProgress(Math.round(fraction * 100)) });
      if (cancelled) return;
      setStatus("ready");
    };

    boot().catch(() => {
      if (!cancelled) setStatus("error");
    });

    return () => {
      cancelled = true;
      stage.close(host);
    };
  }, [attempt, mannequin, nearViewport, requested, stage, subjectKey, variant]);

  // Slow turntable until the reader touches the model. Reduced motion (OS or
  // site setting): no turntable and the idle animation is frozen.
  useEffect(() => {
    if (status !== "ready") return;
    let frame = 0;
    let last = performance.now();
    let paused: boolean | null = null;
    const step = (now: number) => {
      const seconds = Math.min(0.1, (now - last) / 1000);
      last = now;
      const reduced = lessMotion();
      if (reduced !== paused) pauseViewer(stage.viewer, paused = reduced);
      if (!document.hidden && !reduced) stage.spin(AUTO_ROTATE_RADIANS_PER_SECOND * seconds);
      frame = window.requestAnimationFrame(step);
    };
    frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [stage, status]);

  const variants = subject.kind === "mount" ? subject.displays.length : 0;
  const showFallback = status === "error" || status === "unsupported";

  return (
    <div
      ref={rootRef}
      className={styles.viewer}
      data-model-state={status}
      data-model-kind={subject.kind}
      role="img"
      aria-label={text.label(name)}
      tabIndex={status === "ready" ? 0 : -1}
      onKeyDown={stage.onKeyDown}
      onPointerDown={stage.takeOver}
      onWheel={stage.takeOver}
    >
      <div ref={hostRef} className={styles.host} aria-hidden="true" />
      {coarse && status === "ready" ? (
        <div className={styles.touchShield} aria-hidden="true" {...stage.touch} />
      ) : null}
      {showFallback && fallbackImage ? <img className={styles.fallbackImage} src={fallbackImage} alt="" loading="lazy" decoding="async" /> : null}
      {status !== "ready" ? (
        <p className={styles.status} aria-live="polite">
          {status === "loading" ? <><i className={styles.spinner} aria-hidden="true" />{text.loading}{progress > 0 && progress < 100 ? ` ${progress}%` : null}</> : null}
          {status === "idle" && requested ? text.idle : null}
          {status === "idle" && !requested ? (
            <button type="button" className={`${styles.button} ${styles.load}`} data-model-load disabled={!hydrated} onClick={() => setRequested(true)}>
              <span>{text.load}</span>
              {loadHint ? <small>{loadHint}</small> : null}
            </button>
          ) : null}
          {status === "unsupported" ? text.unsupported : null}
          {status === "error" ? (
            <>
              <span>{text.error}</span>
              <button type="button" className={styles.button} onClick={() => setAttempt((value) => value + 1)}>{text.retry}</button>
            </>
          ) : null}
        </p>
      ) : null}
      {controls && status === "ready" ? (
        <div className={styles.controls} data-model-controls>
          <button type="button" className={styles.button} onClick={() => stage.rotate(-1)} aria-label={text.left} title={text.left}><RotateCcw size={20} aria-hidden="true" /></button>
          <button type="button" className={styles.button} onClick={() => stage.rotate(1)} aria-label={text.right} title={text.right}><RotateCw size={20} aria-hidden="true" /></button>
          <button type="button" className={styles.button} onClick={() => stage.zoom("in")} aria-label={text.zoomIn} title={text.zoomIn}><ZoomIn size={20} aria-hidden="true" /></button>
          <button type="button" className={styles.button} onClick={() => stage.zoom("out")} aria-label={text.zoomOut} title={text.zoomOut}><ZoomOut size={20} aria-hidden="true" /></button>
          <button type="button" className={styles.button} onClick={stage.reset} aria-label={text.reset} title={text.reset}><LocateFixed size={20} aria-hidden="true" /></button>
        </div>
      ) : null}
      {controls && subject.kind === "set" && (status === "ready" || status === "error") ? (
        <div className={styles.options} role="group" aria-label={text.mannequin}>
          <button type="button" className={styles.button} aria-pressed={mannequin === "male"} onClick={() => setMannequin("male")} title={text.male}>{text.maleShort}</button>
          <button type="button" className={styles.button} aria-pressed={mannequin === "female"} onClick={() => setMannequin("female")} title={text.female}>{text.femaleShort}</button>
        </div>
      ) : null}
      {controls && variants > 1 && (status === "ready" || status === "error") ? (
        <div className={styles.options}>
          <button type="button" className={`${styles.button} ${styles.wide}`} onClick={() => setVariant((value) => (value + 1) % variants)}>
            {text.variant(variant + 1, variants)}
          </button>
        </div>
      ) : null}
    </div>
  );
}
