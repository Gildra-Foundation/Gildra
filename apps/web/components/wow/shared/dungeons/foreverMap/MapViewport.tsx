"use client";
import { ATLAS_DURATION, ATLAS_EASE } from "@gildra/atlas-ui/motionTokens";
import { useId, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ExternalLink, Minus, Plus, RotateCcw } from "lucide-react";
import type { Lang } from "@/lib/i18n-paths";
import { lessMotion } from "@gildra/atlas-ui/motionPreference";
import { mapCopy } from "./mapCopy";
import styles from "./map.module.css";

export function MapViewport({ src, width, height, viewBox, label, lang, children, activePoint, tools, showOriginal = true }: {
  showOriginal?: boolean; src: string; width?: number; height?: number; viewBox?: string; label: string; lang: Lang; children?: ReactNode; activePoint?: { x: number; y: number };
  /** More controls of the toolbar (a link to this floor). */
  tools?: ReactNode;
}) {
  const relief = useId();
  const plan = /\/(temple-of-atal-hakkar-[13]|wailing-caverns-2)\.en\.webp$/.test(src);
  const t = mapCopy[lang];
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const canvas = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  // Cached map art can finish loading before hydration attaches the handlers.
  // SVG <image> has no complete flag, so observe the same cached resource.
  useEffect(() => {
    const image = canvas.current?.querySelector("img") ?? new Image();
    const ready = () => setState("ready");
    const failed = () => setState("error");
    image.addEventListener("load", ready);
    image.addEventListener("error", failed);
    if (!image.src) image.src = src;
    if (image.complete) {
      if (image.naturalWidth) ready();
      else failed();
    }
    return () => {
      image.removeEventListener("load", ready);
      image.removeEventListener("error", failed);
    };
  }, [src, attempt]);
  const pointX = activePoint?.x;
  const pointY = activePoint?.y;
  useEffect(() => {
    const element = viewport.current;
    if (!element || pointX === undefined || pointY === undefined || state !== "ready") return;
    let frame = 0;
    const center = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => element.scrollTo({ left: element.scrollWidth * pointX / 100 - element.clientWidth / 2, top: element.scrollHeight * pointY / 100 - element.clientHeight / 2, behavior: lessMotion() ? "instant" : "smooth" }));
    };
    center();
    window.addEventListener("hashchange", center);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("hashchange", center); };
  }, [pointX, pointY, state]);
  // Commit one layout at the new zoom. Animate from the previous visible rectangle
  // so the markers and painting move together, even on consecutive clicks.
  const previous = useRef<{ rect: DOMRect; left: number; top: number } | null>(null);
  const motion = useRef<Animation | undefined>(undefined);
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = null;
    const layer = canvas.current;
    const view = viewport.current;
    if (!before || !layer || !view) return;
    view.scrollTo({ left: before.left, top: before.top, behavior: "instant" });
    if (lessMotion() || !layer.animate) return;
    const after = layer.getBoundingClientRect();
    if (!after.width || !before.rect.width) return;
    const x = before.rect.left - after.left, y = before.rect.top - after.top;
    motion.current = layer.animate([
      { transform: `translate(${x}px, ${y}px) scale(${before.rect.width / after.width})` },
      { transform: "none" },
    ], { duration: ATLAS_DURATION, easing: ATLAS_EASE });
    return () => motion.current?.cancel();
  }, [zoom]);

  function changeZoom(next: number, reset = false) {
    const element = viewport.current;
    const value = Math.max(1, Math.min(4, next));
    if (value === zoom || !element || !canvas.current) return;
    const ratio = value / zoom;
    previous.current = {
      rect: canvas.current.getBoundingClientRect(),
      left: reset ? 0 : (element.scrollLeft + element.clientWidth / 2) * ratio - element.clientWidth / 2,
      top: reset ? 0 : (element.scrollTop + element.clientHeight / 2) * ratio - element.clientHeight / 2,
    };
    setZoom(value);
  }
  return <div className={styles.root}>
    <div className={styles.controls}>
      <div className={styles.zoom} role="group" aria-label={t.zoom}>
        <button type="button" aria-label={t.zoomOut} title={t.zoomOut} disabled={zoom === 1} onClick={() => changeZoom(zoom - .5)}><Minus aria-hidden="true" /></button>
        <output aria-live="off">{Math.round(zoom * 100)}%</output>
        <button type="button" aria-label={t.zoomIn} title={t.zoomIn} disabled={zoom === 4} onClick={() => changeZoom(zoom + .5)}><Plus aria-hidden="true" /></button>
      </div>
      <button type="button" aria-label={t.reset} title={t.reset} disabled={zoom === 1} onClick={() => changeZoom(1, true)}><RotateCcw aria-hidden="true" /></button>
      <span className={styles.spacer} />
      {tools}
      {showOriginal && <a href={src} target="_blank" rel="noreferrer" aria-label={t.original} title={t.original}><ExternalLink aria-hidden="true" /></a>}
    </div>
    {state !== "ready" && <div className={styles.status} role="status">{state === "loading" ? t.loading : <>{t.error} <button type="button" onClick={() => { setState("loading"); setAttempt(value => value + 1); }}>{t.retry}</button></>}</div>}
    <div className={styles.frameSpace}>
      <div className={styles.frame}>
        <div className={styles.artwork} aria-hidden="true">
          <span className={styles.crest} />
        </div>
        <div ref={viewport} className={styles.viewport} tabIndex={0} role="region" aria-label={label}
          onKeyDown={event => {
            if (event.target !== event.currentTarget) return;
            if (event.key === "+" || event.key === "=") { event.preventDefault(); changeZoom(zoom + .5); }
            if (event.key === "-") { event.preventDefault(); changeZoom(zoom - .5); }
            if (event.key === "0") { event.preventDefault(); changeZoom(1, true); }
          }}
          onPointerDown={event => {
            if (event.pointerType !== "mouse" || event.button !== 0 || (event.target as HTMLElement).closest("a,button")) return;
            motion.current?.cancel();
            drag.current = { x: event.clientX, y: event.clientY, left: event.currentTarget.scrollLeft, top: event.currentTarget.scrollTop };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={event => { if (drag.current) { event.currentTarget.scrollLeft = drag.current.left + drag.current.x - event.clientX; event.currentTarget.scrollTop = drag.current.top + drag.current.y - event.clientY; } }}
          onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}>
          <div ref={canvas} className={styles.canvas} style={{
            width: `${zoom * 100}%`,
          }}>
            {plan ? <svg className={styles.parchment} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
              <defs>
                <filter id={relief} colorInterpolationFilters="sRGB">
                  {/* Isolate the light corridors and ink their edges over the game parchment. */}
                  <feColorMatrix type="matrix" values="0 0 0 0 .94  0 0 0 0 .78  0 0 0 0 .54  3 0 0 0 -1.25" />
                  <feDropShadow dx="0" dy="0" stdDeviation="1.5" floodColor="#311600" />
                  <feDropShadow dx="0" dy="2" stdDeviation="5" floodColor="#432004" />
                </filter>
              </defs>
              <image key={attempt} onLoad={() => setState("ready")} onError={() => setState("error")} href={src} width={width} height={height} filter={`url(#${relief})`} />
            </svg> : viewBox ? <svg viewBox={viewBox} role="img" aria-label={label}><image key={attempt} href={src} width="2048" height="2048" onLoad={() => setState("ready")} onError={() => setState("error")} /></svg> :
              /* eslint-disable-next-line @next/next/no-img-element */
              <img loading="lazy" fetchPriority="low" decoding="async" key={attempt} src={src} width={width} height={height} alt={label} draggable={false} onLoad={() => setState("ready")} onError={() => setState("error")} />}
            {state === "ready" && children}
          </div>
        </div>
      </div>
    </div>
  </div>;
}
