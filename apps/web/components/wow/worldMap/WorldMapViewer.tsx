"use client";

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { useMediaQuery } from "@/lib/client/useMediaQuery";
import type { AtlasEvent, AtlasMap, AtlasPoi, Lang } from "@/lib/wow/worldMap/bundle";
import { entranceTarget } from "../forever/entranceTarget";
import { instanceName } from "../forever/instanceLocalization";
import { contains, type Camera } from "@gildra/farsight/camera";
import type { MapSet } from "@gildra/farsight/sets";
import type { FrameInfo, Insets, MapEffect } from "@gildra/farsight/types";
import { Farsight } from "@gildra/farsight/Farsight";
import { foreverEntranceSet } from "./foreverEntranceSet";
import { MapLocator } from "./MapLocator";
import { readLayers, storeLayers, type Layers } from "./mapMarkers";
import type { SearchHit } from "./mapSearch";
import { MapTimeline } from "./MapTimeline";
import type { StageHandle } from "./stage";
import { MapControls } from "./ui/MapControls";
import { MapPlacePanel, type PanelSelection } from "./ui/MapPlacePanel";
import { MapSearchBox } from "./ui/MapSearchBox";
import { measureInsets, NARROW_QUERY } from "./ui/layout";
import { placeFacts } from "./ui/placeFacts";
import { useLessMotion } from "./ui/useLessMotion";
import { cameraOf, mapAddress, readAddress } from "./viewer/address";
import { CompareDivider } from "./viewer/CompareDivider";
import { eraIndex } from "./viewer/eraIndex";
import { MapMarkers, type MarkersHandle } from "./viewer/MapMarkers";
import { changedEras, childAt, leadsTo, listedPlaces, overviewOf, pictureName, trailOf, whereabouts } from "./viewer/places";
import { useFullScreen } from "./viewer/useFullScreen";
import { useMapData, useMoments } from "./viewer/useMapData";
import { worldMapCopy } from "./worldMapCopy";
import { eraAt, eraFromParam, eventComparison, eventMoment, hiddenAt, mapIdOfPath, mapLine, orderedEras, positionToPatch, pushesHistory, restOf, viewToQuery } from "./worldMapModel";
import styles from "./worldMapViewer.module.css";

// A flight master belongs to a zone even when a city map covers the landing.
function showsPoint(engine: Farsight, page: AtlasMap, poi: AtlasPoi) {
  const source = engine.maps.get(poi.map);
  return source && contains(page.frame, ...engine.mapPoint(source, poi.x, poi.y));
}

type Selected = { type: "poi"; poi: AtlasPoi; landing?: number } | { type: "event"; event: AtlasEvent } | null;
const isWide = (map: AtlasMap | undefined) => map?.type === "continent" || map?.type === "world";
/** A moment as its patch: 4.1 → "5.1". */
const patchOf = (at: number) => `${Math.floor(at) + 1}.${Math.floor((at % 1) * 10 + 1e-6)}`;

export default function WorldMapViewer({ stage, handle, lang, mapId, homeId, bundleUrl }: {
  stage: RefObject<HTMLElement | null>; handle: RefObject<StageHandle>; lang: Lang; mapId: number | null; homeId: number | null; bundleUrl: string;
}) {
  const copy = worldMapCopy[lang];
  const start = mapId ?? homeId;
  // What the link asked for (the viewer runs in the browser only).
  const [link] = useState(() => readAddress(window.location.search));
  const surface = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Farsight | null>(null);
  const markers = useRef<MarkersHandle>(null);
  const locatorFollow = useRef<((view: [number, number, number, number]) => void) | null>(null);
  const [layers, setLayersState] = useState<Layers>(readLayers);
  const setLayers = (next: Layers) => { setLayersState(next); storeLayers(next); };
  const [layersOpen, setLayersOpen] = useState(false);
  // The moment of the timeline (null: today) and, when comparing, the moment on the left of the divider.
  const [position, setPosition] = useState<number | null>(null);
  const [compare, setCompare] = useState<{ left: number } | null>(null);
  const [divider, setDivider] = useState(0.5);
  // The free stretch of the stage between the title column and the tools (fractions): the divider's tags keep inside it.
  const [room, setRoom] = useState<readonly [number, number]>([0, 1]);
  const [activeSet, setActiveSet] = useState<MapSet | null>(null);
  // The dungeon or raid of a guide's link (`?entrance=`).
  const [guide, setGuide] = useState(link.entrance);
  const entrance = useMemo(() => { const gate = entranceTarget(guide); return gate && { ...gate, name: instanceName(gate.name, lang) }; }, [guide, lang]);
  const [selected, setSelected] = useState<Selected>(null);
  const [focus, setFocus] = useState<AtlasMap | null>(null);
  const [hoverMap, setHoverMap] = useState<number | null>(null);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  /** The view at its deepest / widest zoom (the zoom buttons show it). */
  const [zoomLimit, setZoomLimit] = useState({ in: false, out: false });
  // The canvas shows once the first picture (the era of the link) is in place.
  const [started, setStarted] = useState(false);
  // The first view is loaded: the overview inset (its own pictures) comes after, never competing with it.
  const [tilesLoading, setTilesLoading] = useState(false);
  const [resident, setResident] = useState(false);
  const { full, setFull, toggle: toggleFull } = useFullScreen(stage);
  // Wide screens hang the place panel under the title; phones get a bottom sheet.
  const narrow = useMediaQuery(NARROW_QUERY);
  const reduced = useLessMotion();
  // The page map of the current history entry; a Back/Forward restore must not add entries.
  const entry = useRef<{ mapId: number; depth: number } | null>(null);
  const restoring = useRef(false);
  /** What the link still waits for: its map shown whole (in the era's hierarchy it may sit elsewhere), an event to fly to, a comparison. */
  const opening = useRef<{ whole: boolean; event: AtlasEvent | null; compare: boolean }>({ whole: false, event: null, compare: false });

  // ------------------------------------------------------------ data
  const data = useMapData(bundleUrl);
  const { bundle, art, base, eraData, setFor } = data;
  const eras = useMemo(() => (bundle ? orderedEras(bundle.eras) : []), [bundle]);
  const latest = eras.at(-1);
  const today = latest ? restOf(eras, latest) : 0;
  const pos = position ?? today;
  const era = useMemo(() => eraAt(eras, pos), [eras, pos]);
  const { artNow, artLeft } = useMoments(data, bundleUrl, pos, compare?.left ?? null);
  const shownSet = activeSet ?? base;
  // One picture per place: the maps another one stands for now (the page's own map always shows).
  const hidden = useMemo(() => (shownSet ? hiddenAt(shownSet.maps.values(), artNow[0]?.inactive ?? [], pos, mapId) : new Set<number>()), [shownSet, artNow, pos, mapId]);
  const eraNow = artNow[0] && eraData[artNow[0].id];
  const index = useMemo(() => (bundle && base && shownSet ? eraIndex(bundle, base, shownSet, hidden, eraNow) : null), [bundle, base, shownSet, hidden, eraNow]);
  const byId = index?.byId;
  const points = useMemo(() => new Map(bundle?.pois.map((poi) => [poi.id, poi])), [bundle]);
  // Search offers the places and points of the era on screen (no portal to the Jade Forest in Classic).
  const searchBundle = useMemo(() => (bundle && index ? { ...bundle, pois: [...index.poisByMap.values()].flat() } : bundle), [bundle, index]);
  const existsNow = useCallback((id: number) => Boolean(shownSet?.maps.has(id)) && !hidden.has(id), [shownSet, hidden]);

  // ------------------------------------------------------------ what the engine tells
  const onFrame = useEffectEvent((info: FrameInfo) => {
    // (At rest only: the rubber band at a limit moves the view a little, the buttons stay as they are.)
    if (info.room && !info.moving) {
      const atIn = info.room.in < 0.01, atOut = info.room.out < 0.01;
      if (atIn !== zoomLimit.in || atOut !== zoomLimit.out) setZoomLimit({ in: atIn, out: atOut });
    }
    const engine = engineRef.current;
    // A pin can arrive before its terrain. Report pending tiles separately from the bundle.
    const pending = Boolean(engine?.tiles.pending);
    if (pending !== tilesLoading) setTilesLoading(pending);
    if (engine && markers.current?.frame(info)) locatorFollow.current?.([...engine.unproject(0, 0), ...engine.unproject(info.width, info.height)]);
  });

  /** Writes the view into the address. `refresh`: only the query changed (era, card, comparison) — not a move: it must not use up a flight's history step. */
  const settle = useEffectEvent((focused: AtlasMap, camera: Camera, refresh: boolean) => {
    const engine = engineRef.current;
    if (!engine || !started || (refresh && (engine.pendingFlight || restoring.current))) return;
    // A relative zoom computed while the outgoing sheet is still open would
    // overwrite the destination URL even though the saved camera hasn't moved.
    if (!refresh && engine.atRestoredView) {
      restoring.current = false;
      engine.takeFlown();
      return;
    }
    const poi = selected?.type === "poi" ? selected.poi : null;
    let page = engine.chain(focused.id).findLast((map) => map.page || map.id === homeId) ?? focused;
    // The phone's dock can put the screen centre in a neighbouring zone.
    // Keep a visible landing on its own page, even while the dock resizes.
    const source = poi && engine.maps.get(poi.map);
    if (poi && source && selected?.type === "poi" && selected.landing !== undefined) {
      const [x, y] = engine.project(...engine.mapPoint(source, poi.x, poi.y));
      if (x >= 0 && x <= engine.size.width && y >= 0 && y <= engine.size.height) {
        page = engine.chain(selected.landing).findLast((map) => map.page || map.id === homeId) ?? page;
      }
    }
    const whole = engine.fitMap(page.id);
    if (!whole) return;
    const elsewhere = position !== null && era !== null && Math.abs(pos - today) > 1e-6;
    const onPage = poi && showsPoint(engine, page, poi);
    // Opening the panel happens before the flight settles. Keep the previous history entry intact.
    if (refresh && poi && !onPage) return;
    const url = mapAddress(lang === "ru" ? "/ru" : "", page, homeId, {
      // Still where "show this map whole" left it (panels may have changed size since): no view in the URL.
      view: engine.atHome(focused.id) && (focused.id === page.id || focused.id === entrance?.map) ? null : viewToQuery(camera, page.frame, whole.scale, whole),
      entrance: entrance?.slug,
      era: elsewhere ? era.id : null,
      // A moment other than the era's resting one (a phase: Theramore in ruins from 5.1) is kept exactly.
      at: elsewhere && Math.abs(pos - restOf(eras, era)) > 0.004 ? positionToPatch(pos) : null,
      poi: onPage ? poi.id : undefined,
      event: selected?.type === "event" ? selected.event.id : undefined,
      compare: compare?.left,
    });
    const next = { mapId: page.id, depth: page.depth };
    // Flying into a place (or a level up or down) is a step Back can return from; panning only rewrites the entry.
    if (refresh && entry.current && entry.current.mapId !== next.mapId) return;
    const flown = !refresh && engine.takeFlown();
    const push = !refresh && !restoring.current && pushesHistory(entry.current, next, flown);
    if (!refresh) { restoring.current = false; entry.current = next; }
    if (url === window.location.pathname + window.location.search) return;
    // The incoming card changes the map's usable area. On the same screen, restore the
    // exact camera instead of resolving a relative zoom against the outgoing card.
    // Use a fresh state so Next also picks up the new address for the language links.
    const state = { atlasView: { url, camera, ...engine.size } };
    if (push) window.history.pushState(state, "", url);
    else window.history.replaceState(state, "", url);
  });

  const onFocus = useEffectEvent((chain: AtlasMap[]) => {
    const last = chain.at(-1) ?? null;
    setFocus(last);
    const maps = engineRef.current?.maps;
    if (!bundle || !last || !maps) return;
    handle.current?.setCrumbs(trailOf(chain, homeId, lang));
    // The line tells the map as the era shown draws it (no Pandaria among Azeroth's continents in Cataclysm).
    const shown = { ...bundle, maps: [...maps.values()] };
    handle.current?.setTitle(last.id === homeId ? copy.title : last.name, mapLine(lang, last, shown, true), mapLine(lang, last, shown));
  });

  // ------------------------------------------------------------ engine
  const insets = useEffectEvent((): Insets => {
    const base = measureInsets(stage.current, stage.current?.querySelector("header") ?? null, dock.current, tools.current);
    // The overview inset in the lower right (hidden on small screens: then no corner).
    const box = stage.current?.querySelector("[data-map-locator]")?.getBoundingClientRect();
    return box && box.width > 0 ? { ...base, corner: { width: box.width + 12, height: box.height + 12 } } : base;
  });

  /** Opens the link: its moment, its map or view; what needs the first picture waits in `opening`. */
  const openLink = useEffectEvent((engine: Farsight) => {
    if (!bundle) return;
    window.dispatchEvent(new Event("wow-map-entrance"));
    const linkEra = eraFromParam(link.era, eras, art), event = bundle.events.find((e) => e.id === link.event);
    if (link.at !== null) setPosition(Math.max(0, Math.min(today, link.at)));
    else if (linkEra) setPosition(restOf(eras, linkEra));
    else if (event) setPosition(eventMoment(event, art));
    if (event) setSelected({ type: "event", event });
    if (link.compareAt !== null) setCompare({ left: link.compareAt });
    const map = start === null ? undefined : engine.maps.get(start), camera = map && cameraOf(engine, map, link.view);
    // (The event's place, unless the link has its own view.)
    opening.current = { whole: Boolean(map && !camera), event: (!link.view && event) || null, compare: link.compare && link.compareAt === null };
    if (!map) return;
    const poi = link.poi && points.get(link.poi);
    if (!event && poi && showsPoint(engine, map, poi)) setSelected({ type: "poi", poi, landing: map.id });
    engine.limits.target = !event && poi && showsPoint(engine, map, poi) ? poi.map : map.id;
    if (camera) engine.jumpTo(camera);
    else engine.jumpToMap(map.id);
    entry.current = { mapId: map.id, depth: map.depth };
  });

  const createEngine = useEffectEvent(() => {
    if (!base || !canvas.current || !surface.current) return null;
    return new Farsight(canvas.current, surface.current, base, {
      frame: (info) => onFrame(info),
      focus: (chain) => onFocus(chain),
      hover: (map) => setHoverMap(map?.id ?? null),
      settle: ({ focus: map, camera }) => settle(map, camera, false),
      background: () => setSelected(null),
      set: setActiveSet,
      resident: () => setResident(true),
    }, { alive: layers.alive, reducedMotion: reduced, insets: insets() });
  });
  useEffect(() => {
    if (!bundle) return;
    let engine: Farsight | null;
    // (No WebGL: the first picture and the lists stay.)
    try { engine = createEngine(); } catch { return; }
    if (!engine) return;
    const opened = engine, stageHandle = handle.current;
    engineRef.current = opened;
    // Checks and performance probes read the viewer from the page (dev builds or ?debug only).
    if (process.env.NODE_ENV !== "production" || new URLSearchParams(window.location.search).has("debug")) (window as Window & { __worldMap?: Farsight }).__worldMap = opened;
    openLink(opened);
    stageHandle.onCrumb((id) => opened.flyToMap(id));
    return () => {
      stageHandle.onCrumb(null);
      opened.destroy();
      engineRef.current = null;
    };
  }, [bundle, handle]);

  // Panels change size: the engine fits maps into what stays free.
  useEffect(() => {
    const engine = engineRef.current, el = stage.current;
    if (!bundle || !engine || !el) return;
    const update = () => {
      const next = insets(), width = el.clientWidth;
      engine.setOptions({ insets: next });
      if (width) setRoom((was) => { const free = [next.left / width, 1 - next.right / width] as const; return Math.abs(free[0] - was[0]) + Math.abs(free[1] - was[1]) < 1e-3 ? was : free; });
    };
    update();
    const observer = new ResizeObserver(update);
    // The dock spans the stage and never moves; its panels come, go and change height.
    const panels = () => { observer.disconnect(); for (const panel of [el.querySelector("header"), ...(dock.current?.children ?? [])]) if (panel) observer.observe(panel); };
    panels();
    const docked = new MutationObserver(() => { panels(); update(); });
    if (dock.current) docked.observe(dock.current, { childList: true });
    // The cookie notice lifts the dock by a property written on the stage; the overview inset comes and goes.
    const lifted = new MutationObserver(update);
    lifted.observe(el, { attributes: true, attributeFilter: ["style"], childList: true });
    return () => { observer.disconnect(); docked.disconnect(); lifted.disconnect(); };
  }, [bundle, stage]);
  useEffect(() => { setSlot(stage.current?.querySelector<HTMLElement>("[data-map-slot]") ?? null); }, [stage]);
  useEffect(() => { engineRef.current?.setOptions({ alive: layers.alive, reducedMotion: reduced }); }, [layers.alive, reduced]);

  // ------------------------------------------------------------ the map follows the page
  const flyToEvent = (event: AtlasEvent) => {
    const engine = engineRef.current;
    if (engine && event.map !== null) engine.flyToPoint(event.map, event.x, event.y, isWide(engine.maps.get(event.map)) ? 1.6 : 1.2);
  };

  /** The first picture comes at once, kept on the page's map (the link's view in that era's hierarchy). */
  const showFirst = useEffectEvent((engine: Farsight, set: MapSet) => {
    engine.setMapSet(set, { animate: false, anchor: start });
    setActiveSet(set);
    setStarted(true);
    handle.current?.ready();
  });
  // The map follows the timeline: the moment's maps cross-fade in (at once on the first draw).
  const showMoment = useEffectEvent(() => {
    const engine = engineRef.current, plain = setFor(artNow);
    if (!engine || !plain) return;
    const set = entrance && entrance.era === era?.id ? foreverEntranceSet(plain, entrance.map, copy.riverglades) : plain;
    if (started) { engine.setMapSet(set, { anchor: engine.focus?.id ?? null }); return; }
    showFirst(engine, set);
    const { whole, event } = opening.current;
    if (whole && start !== null) {
      if (entrance && engine.maps.has(entrance.map)) engine.jumpToPoint(entrance.map, entrance.x, entrance.y);
      else engine.jumpToMap(start);
    }
    // Part of opening the link, not a step of its own in the history.
    if (event?.map != null && engine.maps.has(event.map)) { restoring.current = true; flyToEvent(event); }
  });
  useEffect(() => showMoment(), [artNow, era?.id, setFor, entrance]);
  // The era of a link could not load: show today's maps rather than nothing.
  const giveUp = useEffectEvent(() => { if (engineRef.current && base) showFirst(engineRef.current, base); });
  useEffect(() => {
    if (!bundle || started) return;
    const timer = window.setTimeout(giveUp, 5000);
    return () => window.clearTimeout(timer);
  }, [bundle, started]);
  // A view that keeps loading (a slow network) still gets its overview after a while.
  useEffect(() => {
    if (!started || resident) return;
    const timer = window.setTimeout(() => setResident(true), 4000);
    return () => window.clearTimeout(timer);
  }, [started, resident]);

  // Back / Forward: the entry's place, zoom and era come back.
  const onPop = useEffectEvent(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const to = readAddress(window.location.search), target = eraFromParam(to.era, eras, art), gate = entranceTarget(to.entrance);
    setGuide(to.entrance);
    setPosition(to.at ?? (target ? restOf(eras, target) : null));
    const id = mapIdOfPath(window.location.pathname, homeId), map = id === null ? undefined : engine.maps.get(id);
    if (!map) return;
    restoring.current = true;
    entry.current = { mapId: map.id, depth: map.depth };
    const poi = to.poi && points.get(to.poi);
    const event = bundle?.events.find(item => item.id === to.event);
    setSelected(event ? { type: "event", event } : poi && showsPoint(engine, map, poi) ? { type: "poi", poi, landing: map.id } : null);
    engine.limits.target = !event && poi && showsPoint(engine, map, poi) ? poi.map : map.id;
    const saved = window.history.state?.atlasView;
    const restore = Boolean(to.view && saved?.url === window.location.pathname + window.location.search &&
      saved.width === engine.size.width && saved.height === engine.size.height);
    const camera = restore ? saved.camera as Camera : cameraOf(engine, map, to.view);
    if (camera) engine.jumpTo(camera, { restore });
    else if (gate && engine.maps.has(gate.map)) engine.jumpToPoint(gate.map, gate.x, gate.y);
    else engine.jumpToMap(map.id);
  });
  useEffect(() => {
    const pop = () => onPop();
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);

  useEffect(() => {
    const engine = engineRef.current, left = compare && setFor(artLeft);
    if (left) engine?.setHidden(left.key, hiddenAt(left.maps.values(), artLeft[0]?.inactive ?? [], compare.left, mapId));
    engine?.setCompare(left ? { left, at: divider } : null);
  }, [compare, divider, artLeft, setFor, mapId]);
  useEffect(() => { if (shownSet) engineRef.current?.setHidden(shownSet.key, hidden); }, [shownSet, hidden]);
  // The living map's lights: capitals pulse, portals swirl (with their marker layers on).
  useEffect(() => {
    const lights: MapEffect[] = [];
    if (layers.alive) for (const { kind, map, x, y } of [...(index?.poisByMap.values() ?? [])].flat()) {
      if ((kind === "capital" && layers.cities) || (kind === "portal" && layers.portals)) lights.push({ map, x, y, kind });
    }
    engineRef.current?.setEffects(lights);
  }, [index, layers]);
  // Another era's maps: the title line and trail tell the place as that era draws it.
  useEffect(() => {
    const engine = engineRef.current;
    if (engine?.focus) onFocus(engine.chain(engine.focus.id));
  }, [activeSet]);
  useEffect(() => {
    const engine = engineRef.current;
    if (engine?.focus) settle(engine.focus, engine.view, true);
  }, [era?.id, position, selected, compare]);
  useEffect(() => {
    handle.current?.setFull(full);
    const timer = window.setTimeout(() => engineRef.current?.resize(), 60);
    return () => window.clearTimeout(timer);
  }, [full, handle]);

  // ------------------------------------------------------------ actions
  const openMap = (id: number) => { setSelected(null); engineRef.current?.flyToMap(id); };
  const openPoi = (poi: AtlasPoi) => {
    const engine = engineRef.current;
    if (!engine) return;
    // A point that is a place of its own (Dalaran over the Broken Isles) opens that map.
    if (poi.target !== undefined && engine.maps.has(poi.target)) { openMap(poi.target); return; }
    if (!engine.maps.has(poi.map)) return;
    setGuide(null);
    setSelected({ type: "poi", poi, landing: poi.map });
    // Points of a big map: come close enough to see the place itself.
    engine.flyToPoint(poi.map, poi.x, poi.y, isWide(engine.maps.get(poi.map)) ? 5 : 1.8);
  };
  const openEvent = (event: AtlasEvent) => {
    setSelected({ type: "event", event });
    setPosition(eventMoment(event, art));
    flyToEvent(event);
  };
  const pickHit = (hit: SearchHit) => {
    if (hit.type === "map") openMap(hit.map.id);
    else if (hit.type === "poi") openPoi(hit.poi);
    else openEvent(hit.event);
  };
  const highlight = (id: number | null) => { setHoverMap(id); engineRef.current?.highlight(id); };

  const changedHere = useMemo(() => (focus ? changedEras(focus, eras, art, artNow) : []), [focus, eras, art, artNow]);
  const toggleCompare = () => {
    if (compare) { setCompare(null); return; }
    // The last picture before the event's result on the left, the result on the right.
    const pair = selected?.type === "event" ? eventComparison(selected.event, art, eras) : null;
    if (pair) { setPosition(pair.right); setCompare({ left: pair.left }); return; }
    const other = changedHere.findLast((earlier) => restOf(eras, earlier) < pos) ?? changedHere[0];
    if (!other) return;
    const at = restOf(eras, other);
    setCompare({ left: Math.min(at, pos) });
    if (at >= pos) setPosition(at);
  };
  // A link with cmp=1: the comparison opens once the map knows what changed here.
  const compareLink = useEffectEvent(() => {
    if (!opening.current.compare || compare) return;
    opening.current.compare = false;
    toggleCompare();
  });
  useEffect(() => { if (started && focus) compareLink(); }, [started, focus]);

  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (selected) setSelected(null);
    else if (compare && event.target !== surface.current) setCompare(null);
    else if (full && !document.fullscreenElement) setFull(false);
    // Nothing to close: one level up, like the game's map.
    else if (event.target === surface.current) { event.preventDefault(); engineRef.current?.up(); }
  });
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") onEscape(event); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  // ------------------------------------------------------------ render
  // What the place in focus holds (zones, cities, continents): its instances and the events there.
  const facts = useMemo(() => (focus && index && bundle && focus.type !== "cosmic" && focus.type !== "world" ? placeFacts(focus, index.byId, index.poisByMap, bundle.events) : null), [focus, index, bundle]);
  const list = useMemo(() => (focus && byId ? listedPlaces(byId, focus, lang) : null), [focus, byId, lang]);
  if (data.failed) return <p className={styles.fallback} data-map-ui>{copy.noWebgl}</p>;

  const event = selected?.type === "event" ? selected.event : null;
  const selection: PanelSelection = selected?.type === "poi" ? { ...selected, where: byId ? whereabouts(byId, selected.poi.map) : "", target: leadsTo(byId, selected.poi) } : selected;
  const panel = bundle ? (
    <MapPlacePanel lang={lang} facts={facts} places={list?.places ?? []} placesTitle={list?.title ?? copy.places} placesKind={list?.kind ?? "city"} current={focus?.id ?? null} selection={selection} sheet={narrow}
      onClose={() => setSelected(null)} onPoi={openPoi} onEvent={openEvent} onMap={openMap} onHoverMap={highlight} />
  ) : null;
  const controls = (
    <MapControls lang={lang} canUp={Boolean(focus && focus.parent !== null)} full={full} layers={layers} layersOpen={layersOpen} limit={zoomLimit}
      onZoom={(factor) => engineRef.current?.zoomBy(factor)} onWhole={() => engineRef.current?.showWhole()} onUp={() => engineRef.current?.up()} onLayersOpen={setLayersOpen} onLayers={setLayers} onFull={toggleFull} />
  );
  // The divider's tags name the pictures; two of one name also tell their patch.
  const leftName = pictureName(artLeft, focus) ?? era?.name ?? "", rightName = pictureName(artNow, focus) ?? era?.name ?? "";
  const patchAt = (at: number) => (leftName === rightName ? patchOf(at) : undefined);
  const overview = focus && byId && !narrow && resident ? overviewOf(byId, focus) : null;

  return (
    <>
      <div ref={surface} className={styles.surface} tabIndex={0} role="application" aria-label={copy.map} aria-roledescription={copy.map}
        data-alive={layers.alive && !reduced ? "" : undefined} data-ready={started ? "" : undefined}
        data-pointer={hoverMap !== null && hoverMap !== focus?.id ? "" : undefined}>
        <canvas ref={canvas} className={styles.canvas} role="img" aria-labelledby="world-map-title" />
        <MapMarkers ref={markers} engine={engineRef} surface={surface} lang={lang} index={index} points={points} layers={layers} era={era} still={reduced}
          selected={selected ? (selected.type === "poi" ? `poi ${selected.poi.id}` : `event ${selected.event.id}`) : null} hoverMap={hoverMap} entrance={entrance?.era === era?.id ? entrance : null}
          onHoverMap={highlight} onMap={openMap} onEvent={openEvent}
          onPoi={(poi) => { setSelected({ type: "poi", poi }); if (poi.target) engineRef.current?.flyToMap(poi.target); }} />
      </div>

      {compare ? (
        <CompareDivider lang={lang} stage={stage} at={divider} room={room} onMove={setDivider}
          left={{ name: leftName, accent: eraAt(eras, compare.left)?.accent, patch: patchAt(compare.left) }} right={{ name: rightName, accent: era?.accent, patch: patchAt(pos) }} />
      ) : null}

      {/* Search and the place panel live in the title column (wide screens); on phones the search and tools share the header row. */}
      {slot ? createPortal(<>{searchBundle ? <MapSearchBox lang={lang} bundle={searchBundle} bundleUrl={bundleUrl} byId={byId} exists={existsNow} onPick={pickHit} /> : null}{narrow ? controls : panel}</>, slot) : null}
      {narrow ? null : <div ref={tools} className={styles.tools}>{controls}</div>}
      {overview && focus && byId ? (
        <MapLocator key={overview.id} lang={lang} map={overview} here={focus} followRef={locatorFollow} onPick={(id, x, y) => openMap(childAt(byId, id, x, y) ?? id)} />
      ) : null}

      <div ref={dock} className={styles.dock} data-map-ui>
        {narrow ? panel : null}
        {eras.length > 1 ? (
          <MapTimeline lang={lang} eras={eras} events={bundle?.events ?? []} phases={art} position={pos} activeEvent={event}
            compare={Boolean(compare)} compareLeft={compare?.left ?? null} canCompare={changedHere.length > 0 || Boolean(event && (event.before || event.changed?.length))}
            onPosition={setPosition} onCompareLeft={(left) => setCompare({ left })} onEvent={openEvent} onCompare={toggleCompare} />
        ) : null}
      </div>
      {!bundle || (tilesLoading && selected) ? <p className={styles.loading} role="status">{copy.loading}</p> : null}
    </>
  );
}
