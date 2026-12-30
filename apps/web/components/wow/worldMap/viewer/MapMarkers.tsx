"use client";

import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref, type RefObject } from "react";
import { ArrowUpRight, Hourglass, MapPin } from "lucide-react";
import type { AtlasEra, AtlasEvent, AtlasPoi, Lang } from "@/lib/wow/worldMap/bundle";
import type { FrameInfo } from "@gildra/farsight/types";
import type { Farsight } from "@gildra/farsight/Farsight";
import { pickMarkers, type Layers, type Marker } from "../mapMarkers";
import { EVENT_ICON, KIND_ICON } from "@/components/wow/worldMap/ui/mapIcons";
import { MapHoverName } from "@/components/wow/worldMap/ui/MapHoverName";
import { worldMapCopy } from "../worldMapCopy";
import styles from "../worldMapViewer.module.css";
import type { EraIndex } from "./eraIndex";
import { leadsTo } from "./places";

type Placed = Marker & { sx: number; sy: number };
type Point = [number, number];
/** The entrance a guide's link points at. */
type Entrance = { kind: string; slug: string; name: string; map: number; x: number; y: number; approximate: boolean };
/** `frame`: follows the camera, outside React; tells whether the view changed since the last frame. */
export type MarkersHandle = { frame(info: FrameInfo): boolean };

const moveTo = ([x, y]: Point) => `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;

/** Markers are centred on their point; a capital's name hangs under its glowing seal; a name may step clear of painted words. */
const anchor = (marker: Marker) => (marker.type === "map" && marker.capital ? "translate(-50%, -15px)" : marker.type === "map" && marker.shift ? `translate(-50%, calc(-50% + ${marker.shift}px))` : "translate(-50%, -50%)");

// Position the label from projected coordinates, without measuring text during camera motion.
function placeMarker(el: HTMLElement, marker: Marker, at: Point, width: number) {
  el.style.transform = `${moveTo(at)} ${anchor(marker)}`;
  if (marker.type === "event") {
    el.style.setProperty("--event-x", `${at[0]}px`);
    el.style.setProperty("--map-width", `${width}px`);
  }
}

/** Puts the tip of the pin on a dungeon's entrance; only its caption shifts away from the controls. */
function placeEntrance(pin: HTMLElement, { map, x, y }: Entrance, engine: Farsight, info: FrameInfo) {
  const zone = engine.maps.get(map), caption = pin.firstElementChild as HTMLElement;
  pin.hidden = !zone;
  if (!zone) return;
  const [sx, sy] = engine.project(...engine.mapPoint(zone, x, y)), { left, right, top } = engine.viewInsets;
  const margin = Math.min(123, (info.width - left - right) / 2);
  const captionX = Math.max(left + margin, Math.min(info.width - right - margin, sx));
  caption.style.translate = `${captionX - sx}px ${sy < top + 96 ? "calc(100% + 40px)" : "0px"}`;
  caption.style.visibility = sx < left || sx > info.width - right || sy < top || sy > info.height ? "hidden" : "visible";
  pin.style.transform = `translate3d(${sx}px,${sy}px,0) translate(-50%,-100%)`;
}

/** The points, names and events over the map, the tooltip of the point under the pointer and its flight routes. */
export function MapMarkers({ ref, engine, surface, lang, index, points, layers, era, still, selected, hoverMap, entrance, onHoverMap, onMap, onPoi, onEvent }: {
  ref: Ref<MarkersHandle>; engine: RefObject<Farsight | null>; surface: RefObject<HTMLElement | null>; lang: Lang;
  index: EraIndex | null; points: ReadonlyMap<string, AtlasPoi>; layers: Layers; era: AtlasEra | null;
  /** Less motion: the routes do not run. */
  still: boolean;
  selected: string | null; hoverMap: number | null; entrance: Entrance | null;
  onHoverMap(id: number | null): void; onMap(id: number): void; onPoi(poi: AtlasPoi): void; onEvent(event: AtlasEvent): void;
}) {
  const copy = worldMapCopy[lang], prefix = lang === "ru" ? "/ru" : "";
  const [markers, setMarkers] = useState<Placed[]>([]);
  const [tip, setTip] = useState<AtlasPoi | null>(null);
  const els = useRef(new Map<string, HTMLElement>());
  const pin = useRef<HTMLDivElement>(null);
  const tipEl = useRef<HTMLDivElement>(null);
  const routes = useRef<SVGSVGElement>(null);
  const tipTimer = useRef(0);
  const view = useRef({ x: NaN, y: NaN, scale: NaN, width: 0, height: 0, focus: -1, deep: false });
  /** When the markers were last chosen; 0: they are to be chosen anew. */
  const picked = useRef(0);

  useEffect(() => { picked.current = 0; engine.current?.invalidate(); }, [engine, layers, index, entrance, selected]);
  useEffect(() => () => window.clearTimeout(tipTimer.current), []);

  /** Where a point is on screen. */
  const spot = ({ map, x, y }: AtlasPoi): Point | null => {
    const e = engine.current, on = index?.byId.get(map);
    return e && on ? e.project(...e.mapPoint(on, x, y)) : null;
  };
  const placeTip = () => {
    const at = tip && spot(tip);
    if (at && tipEl.current) tipEl.current.style.transform = moveTo(at);
  };
  // A new tooltip starts at its point; then the frames move it with the map.
  useLayoutEffect(placeTip);

  const drawRoutes = (from: AtlasPoi) => from.routes?.forEach((id, i) => {
    const target = points.get(id), a = spot(from), b = target && spot(target);
    if (!a || !b) return;
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.22;
    routes.current?.children[i]?.setAttribute("d", `M${a[0].toFixed(1)} ${a[1].toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`);
  });

  const frame = (info: FrameInfo) => {
    const e = engine.current, last = view.current, { camera: { x, y, scale }, width, height } = info;
    if (!e || !index) return false;
    // The dotted line runs towards the destinations.
    if (!still) for (const path of (routes.current?.children ?? []) as Iterable<SVGPathElement>) path.style.setProperty("stroke-dashoffset", String((-info.time * 22) % 1000));
    // A new map in view, or the ground coming in under a resting one: other names show then.
    // (The map the frame was composed around: it changes one frame after the map in view does.)
    const focus = info.drawn.find((entry) => entry.role === "focus")?.map.id ?? info.focus.id, deep = (info.ground ?? 0) > 0.6;
    const changed = focus !== last.focus || deep !== last.deep;
    // A frame of the living layers only (the camera has not moved): the markers stay where they are.
    if (!changed && picked.current !== 0 && x === last.x && y === last.y && scale === last.scale && width === last.width && height === last.height) return false;
    view.current = { x, y, scale, width, height, focus, deep };
    for (const marker of markers) {
      const el = els.current.get(marker.key);
      if (el) placeMarker(el, marker, e.project(marker.ax, marker.ay), width);
    }
    if (pin.current && entrance) placeEntrance(pin.current, entrance, e, info);
    placeTip();
    if (tip) drawRoutes(tip);
    const now = performance.now();
    if (changed || now - picked.current > (info.moving ? 160 : 60)) {
      picked.current = now;
      const point = selected?.startsWith("poi ") ? points.get(selected.slice(4)) : undefined;
      const next = pickMarkers(info, index, layers, era, (ax, ay) => e.project(ax, ay), (map) => map.art, lang, point);
      if (next.length !== markers.length || next.some((marker, i) => marker.key !== markers[i].key)) setMarkers(next);
      // Checks read the markers of the frame beside the engine (dev builds or ?debug only, as the engine itself).
      const probe = window as Window & { __worldMap?: unknown; __worldMapMarkers?: unknown };
      if (probe.__worldMap) probe.__worldMapMarkers = next.map(({ key, owner, label, type, sx, sy }) => ({ key, owner, label, type, sx, sy }));
    }
    return true;
  };
  useImperativeHandle(ref, () => ({ frame }));

  // The tooltip of a point waits a moment after the pointer leaves: it can be reached to follow its link.
  const hover = (poi: AtlasPoi | null) => {
    window.clearTimeout(tipTimer.current);
    if (poi) setTip(poi);
    else tipTimer.current = window.setTimeout(() => setTip(null), 240);
  };

  const mark = (marker: Placed) => {
    const place = (el: HTMLElement | null) => {
      if (!el) { els.current.delete(marker.key); return; }
      els.current.set(marker.key, el);
      placeMarker(el, marker, engine.current?.project(marker.ax, marker.ay) ?? [marker.sx, marker.sy], view.current.width);
    };
    if (marker.type === "map") {
      const { id } = marker.map;
      return (
        <button key={marker.key} ref={place} type="button" data-map-ui className={styles.mapLabel} data-size={marker.size} data-capital={marker.capital ? "" : undefined} data-quiet={marker.quiet ? "" : undefined}
          data-covers={marker.covers ? "" : undefined} data-faction={marker.faction} data-hover={hoverMap === id ? "" : undefined}
          onClick={() => onMap(id)} onPointerEnter={() => onHoverMap(id)} onPointerLeave={() => onHoverMap(null)}>
          {marker.capital ? <span className={styles.glow} aria-hidden="true" /> : null}
          <span className={styles.labelText}>{marker.label}</span>
        </button>
      );
    }
    if (marker.type === "event") {
      const Rune = EVENT_ICON[marker.event.kind ?? ""] ?? Hourglass;
      return (
        <button key={marker.key} ref={place} type="button" data-map-ui className={styles.eventMarker} data-current={marker.current ? "" : undefined}
          data-selected={selected === `event ${marker.event.id}` ? "" : undefined} aria-label={marker.label} onClick={() => onEvent(marker.event)}>
          <span className={styles.eventRune} aria-hidden="true"><Rune /></span>
          <span className={styles.markerName}>{marker.label}</span>
        </button>
      );
    }
    if (marker.kind === "zone-label") {
      return (
        <span key={marker.key} ref={place} className={styles.mapLabel} data-size="continent" data-static="">
          <span className={styles.labelText}>{marker.label}</span>
        </span>
      );
    }
    const Icon = KIND_ICON[marker.kind], { poi } = marker;
    return (
      <button key={marker.key} ref={place} type="button" data-map-ui className={styles.poi} data-kind={marker.kind} data-faction={marker.faction}
        data-labelled={marker.showLabel ? "" : undefined} data-side={marker.showLabel ? marker.side : undefined}
        data-selected={selected === `poi ${poi.id}` ? "" : undefined} data-tip={tip?.id === poi.id ? "" : undefined}
        aria-label={`${marker.label}, ${copy.kind[marker.kind]}`} onClick={() => onPoi(poi)}
        onPointerEnter={(event) => { if (event.pointerType !== "touch") hover(poi); }} onPointerLeave={() => hover(null)}>
        <span className={styles.poiIcon} aria-hidden="true"><Icon /></span>
        <span className={styles.markerName}>{marker.label}</span>
      </button>
    );
  };

  // The name under the pointer, unless its label is on screen already (that label lights up instead).
  const labelled = markers.some((marker) => marker.type === "map" && marker.map.id === hoverMap && !marker.quiet);
  return (
    <>
      {tip?.routes?.length ? <svg ref={routes} className={styles.routes} aria-hidden="true">{tip.routes.map((id) => <path key={id} />)}</svg> : null}
      <div className={styles.markers}>
        {entrance ? (
          <div key={entrance.slug} ref={pin} hidden className={styles.entrancePin}>
            <a data-map-ui href={`${prefix}/wow/forever/${entrance.kind}/${entrance.slug}`}>{entrance.approximate ? copy.entranceNear : copy.entrance} · {entrance.name}</a>
            <MapPin aria-hidden />
          </div>
        ) : null}
        {markers.map(mark)}
        {tip ? <PoiTip key={tip.id} ref={tipEl} poi={tip} lang={lang} target={leadsTo(index?.byId, tip)} onHover={(over) => hover(over ? tip : null)} /> : null}
      </div>
      <MapHoverName surface={surface} name={hoverMap === null || labelled ? null : index?.byId.get(hoverMap)?.name ?? null} />
    </>
  );
}

/** The point's tooltip, as the game shows it: name, kind, where a portal leads, a link to our page. */
function PoiTip({ ref, poi, lang, target, onHover }: { ref: Ref<HTMLDivElement>; poi: AtlasPoi; lang: Lang; target?: string; onHover(over: boolean): void }): ReactNode {
  const copy = worldMapCopy[lang], Icon = KIND_ICON[poi.kind];
  return (
    <div ref={ref} className={styles.poiTip} data-map-ui data-kind={poi.kind} data-faction={poi.faction} onPointerEnter={() => onHover(true)} onPointerLeave={() => onHover(false)}>
      <div className={styles.poiTipBody}>
        <p className={styles.poiTipKind}>
          <Icon aria-hidden="true" />
          {copy.kind[poi.kind]}{poi.faction && poi.faction !== "neutral" ? ` · ${copy.faction[poi.faction]}` : ""}
        </p>
        <p className={styles.poiTipName}>{poi.name}</p>
        {target ? <p className={styles.poiTipText}>{copy.leadsTo}: {target}</p> : null}
        {poi.href ? <a className={styles.poiTipLink} href={`${lang === "ru" ? "/ru" : ""}${poi.href}`} tabIndex={-1}>{copy.open}<ArrowUpRight aria-hidden="true" /></a> : null}
      </div>
    </div>
  );
}
