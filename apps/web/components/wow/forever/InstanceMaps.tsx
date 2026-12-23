"use client";
import { GuideValue } from "./shared/GuideValue";
import { locationCaution } from "./map/encounterStarts";
import { RouteLines } from "./map/RouteLines";
import { dungeonCopy } from "../shared/dungeons/dungeonCopy";
import { DungeonSync } from "../shared/dungeons/DungeonSync";
import { layers, nearby, type Layer, type flag } from "./map/layers";
import { PullUnit } from "./PullUnit";
import { extraCopy } from "./map/extraCopy";
import type { pullModel } from "./map/pullModel";
import { RunControls } from "../shared/dungeons/RunControls";
import { useRun, usePartyRole } from "../shared/dungeons/useDungeonSave";
import { lessMotion } from "@gildra/atlas-ui/motionPreference";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Layers } from "lucide-react";
import { BossIcon, RouteIcon } from "@gildra/atlas-ui/icons/game";
import { AtlasSegmented } from "@gildra/atlas-ui/AtlasSegmented";
import type { Lang } from "@/lib/i18n-paths";
import { roleAdvice } from "./map/roleAdviceCopy";
import { MapViewport } from "../shared/dungeons/foreverMap/MapViewport";
import { foreverFrame } from "../shared/frames/paintedFrames";
import { pinMetrics, positionPins } from "../shared/dungeons/foreverMap/positionPins";
import { mapCopy } from "../shared/dungeons/foreverMap/mapCopy";
import { navigateDungeon, readDungeonLocation, useDungeonLocation } from "./map/navigation";
import type { Stop } from "./map/pullModel";
import { dungeonGuideCopy } from "./dungeonGuideCopy";
import styles from "../shared/dungeons/foreverMap/map.module.css";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";

export type InstanceMap = { src: string; width: number; height: number; lines?: string[]; label?: Partial<Record<Lang, string>> };
const label = (stop: Stop) => stop.units.map(u => (u.count > 1 ? u.count + " × " : "") + u.label).join(" · ");

export function InstanceMaps({ unplaced, otherBosses, flags, slug, maps, stops, lang, name }: Pick<ReturnType<typeof pullModel>, "unplaced" | "otherBosses"> & {
  flags: ReturnType<typeof flag>[]; slug: string; maps: InstanceMap[]; stops: Stop[]; lang: Lang; name: string;
}) {
  const url = useDungeonLocation();
  const location = readDungeonLocation(url);
  const number = Number(url.match(/#pull-([1-9]\d*)$/)?.[1]);
  const explicit = stops[number - 1] ?? (location.encounter ? stops.find(s => s.encounter === location.encounter) : undefined);
  const selected = new URLSearchParams(url.split("#")[0]).get("layer") as Layer;
  const layer = selected && Object.hasOwn(layers, selected) && selected !== "all" && flags.some(f => f[selected]) && (!explicit || flags[stops.indexOf(explicit)][selected]) ? selected : "all";
  const visible = stops.flatMap((_, i) => layer === "all" || flags[i][layer] ? [i] : []);
  const requested = explicit?.floor ?? location.mapFloor ?? location.floor;
  const floor = requested && maps[requested - 1] ? requested : stops[visible[0]]?.floor ?? 1;
  const active = explicit && visible.includes(stops.indexOf(explicit)) ? explicit : stops.find((s, i) => s.floor === floor && visible.includes(i));
  const index = active ? stops.indexOf(active) : -1;
  const previous = visible.filter(i => i < index).at(-1);
  const following = visible.find(i => i > index);
  const strip = useRef<HTMLElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [run] = useRun(slug);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const node = root.current;
    if (!expanded || !node) return;
    const trigger = document.activeElement;
    const escape = (e: KeyboardEvent) => {
      if (node.querySelector("dialog[open]")) return;
      if (e.key === "Escape") setExpanded(false);
      if (e.key !== "Tab") return;
      const controls = Array.from(node.querySelectorAll<HTMLElement>("button:enabled, a[href], summary, [tabindex]"))
        .filter(el => el.tabIndex >= 0 && el.getClientRects().length);
      const first = controls[0], last = controls[controls.length - 1];
      if (!first || !last) return;
      if (!node.contains(document.activeElement) || document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    node.setAttribute("popover", "manual");
    node.showPopover?.();
    if (trigger instanceof HTMLElement && node.contains(trigger)) trigger.focus({ preventScroll: true });
    window.addEventListener("keydown", escape);
    return () => {
      node.hidePopover?.();
      node.removeAttribute("popover");
      document.body.style.overflow = previous;
      if (trigger instanceof HTMLElement && node.contains(trigger)) trigger.focus({ preventScroll: true });
      window.removeEventListener("keydown", escape);
    };
  }, [expanded]);
  const t = mapCopy[lang];
  const c = dungeonGuideCopy[lang];
  const [role, setRole] = usePartyRole();
  const [showRoute, setShowRoute] = useState(true);
  const caution = active && locationCaution(slug, active, lang);
  useEffect(() => {
    const row = strip.current;
    const item = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && item) row.scrollTo({ left: item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2, behavior: lessMotion() ? "instant" : "smooth" });
  }, [index, layer]);
  useEffect(() => {
    // The opened address and a link from another block bring the reader to the map; a choice on the map keeps the place.
    const reveal = (event?: Event) => {
      if (event?.isTrusted !== false && /^#(pulls|(pull|map-floor)-\d+)$/.test(window.location.hash)) root.current?.scrollIntoView({ block: "start" });
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  const select = (i: number) => navigateDungeon(`#pull-${i + 1}`, stops[i].floor);
  function changeLayer(value: Layer) {
    const link = new URL(window.location.href);
    if (value === "all") link.searchParams.delete("layer");
    else link.searchParams.set("layer", value);
    const first = value === "all" ? Math.max(index, 0) : flags.findIndex(f => f[value]);
    link.hash = "pull-" + (first + 1);
    link.searchParams.set("mapFloor", String(stops[first].floor));
    window.history.pushState(window.history.state, "", link);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }
  const floorName = (map: InstanceMap, i: number) => (slug !== "blackrock-spire" && map.label?.[lang]) || `${t.floor} ${i + 1}`;
  function content(map: InstanceMap, i: number) {
    return <MapViewport showOriginal={false} frame={foreverFrame(slug, 22)} key={map.src} src={map.src} width={map.width} height={map.height}
      label={`${name} · ${floorName(map, i)}`} lang={lang} activePoint={active?.floor === i + 1 ? active : undefined}
      tools={<>
        {maps.length > 1 && <label className={styles.floor}><Layers size={16} aria-hidden="true" />
          <AtlasSelect aria-label={t.floor} value={floor} onChange={event => {
            const next = Number(event.target.value);
            navigateDungeon(`#map-floor-${next}`, next);
          }}>{maps.map((entry, index) => <option key={entry.src} value={index + 1}>{floorName(entry, index)}</option>)}</AtlasSelect>
        </label>}
        {!!map.lines?.length && <button type="button" aria-pressed={showRoute} title={t.route} aria-label={t.route}
          onClick={() => setShowRoute(value => !value)}><RouteIcon size={18} /></button>}
      </>}>
      {showRoute && <RouteLines map={map} patrol={active?.floor === i + 1 ? active.patrol : undefined} />}
      <Markers visible={visible} flags={flags} done={run.done} stops={stops} floor={i + 1} active={index} select={select} />
    </MapViewport>;
  }
  return <div ref={root} role={expanded ? "dialog" : undefined} aria-modal={expanded || undefined}
    aria-label={expanded ? name : undefined} className={styles.atlas} data-instance-map data-answer data-floor={floor} data-expanded={expanded}>
    <RunControls title={name} bosses={stops.filter(s => s.kind === "boss").length}
      slug={slug} ru={lang === "ru"} total={stops.length} index={index} visible={visible}
      next={select} expanded={expanded} expand={() => setExpanded(!expanded)} />
    <div className={styles.layers} role="group" aria-label={c.pulls}>
      {(Object.keys(layers) as Layer[]).map(key => (key === "all" || flags.some(f => f[key])) && <button key={key} type="button" aria-pressed={key === layer} onClick={() => changeLayer(key)}>
        {layers[key][lang === "ru" ? 1 : 0]}
      </button>)}
    </div>
    <nav ref={strip} className={styles.strip} aria-label={c.pulls} data-pull-strip>
      {stops.map((stop, i) => visible.includes(i) && <button key={i} type="button" data-pull-choice={i} data-cleared={run.done.includes(i)}
        aria-pressed={i === index} title={label(stop)} onClick={() => select(i)}>
        <b>{i + 1}</b>
        {stop.kind === "boss" && <BossIcon size={16} />}
        <span>{stop.units[0].label}</span>
      </button>)}
    </nav>
    <div className={styles.workspace}>
      {content(maps[floor - 1], floor - 1)}
      <aside className={styles.panel} data-testid="pull-selected-panel">
        <header className={styles.head}>
          <h3 aria-live="polite">{active ? <>{t.pull} <GuideValue>{index + 1} / {stops.length}</GuideValue></> : floorName(maps[floor - 1], floor - 1)}</h3>
          <button type="button" disabled={previous === undefined} onClick={() => select(previous!)} aria-label={t.prev}><ChevronLeft /></button>
          <button type="button" disabled={following === undefined} onClick={() => select(following!)} aria-label={t.next}><ChevronRight /></button>
        </header>
        {!active ? <p>{t.transit}</p> : <>
          <AtlasSegmented aria-label={c.role} size="sm" fullWidth value={role} onValueChange={setRole}
            options={([ "all", "tank", "healer", "dps" ] as const).map(value => ({ value, label: c[value] }))} />
          <div key={index} className={styles.details}>
            {role !== "all" && <p data-role-advice={role}><strong>{c[role]}.</strong> {roleAdvice(active.units[0].name, role, lang, active)}</p>}
            {caution && <p className={styles.note}>{caution}</p>}
            {active.patrol && <p className={styles.note}>{showRoute ? dungeonCopy[lang].patrolVisible : dungeonCopy[lang].patrolHidden}</p>}
            {nearby(active).map(quest => <p key={quest.url}><strong>{c.quest}:</strong> <a href="#quests" onClick={() => setExpanded(false)}>{quest[lang]}</a></p>)}
            {active.units.map((unit, i) => <PullUnit key={unit.name} unit={unit} lang={lang} role={role} open={i === 0}
              boss={i === 0 ? active.encounter : undefined} notes={i === 0 ? active.notes : undefined} closeMap={() => setExpanded(false)} />)}
          </div>
        </>}
        {(unplaced.length > 0 || otherBosses.length > 0) && <details className={styles.extra}>
          <summary>{extraCopy[lang].title}</summary>
          <div className={styles.details}>
            {otherBosses.map(({ unit, encounter, plan }) => <PullUnit key={unit.name} boss={encounter} unit={unit} lang={lang} role={role} notes={plan} closeMap={() => setExpanded(false)} />)}
            {unplaced.map(unit => <PullUnit key={unit.name} unit={unit} lang={lang} role={role} />)}
          </div>
        </details>}
      </aside>
    </div>
    <DungeonSync key={slug} slug={slug} ru={lang === "ru"} total={stops.length} />
  </div>;
}

function Markers({ visible, flags, done, stops, floor, active, select }: {
  visible: number[]; flags: ReturnType<typeof flag>[]; done: number[]; stops: Stop[]; floor: number; active: number; select: (i: number) => void;
}) {
  const layer = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize(entry.contentRect));
    observer.observe(layer.current!);
    return () => observer.disconnect();
  }, []);
  const pins = stops.map((s, i) => ({ ...s, i })).filter(s => s.floor === floor && visible.includes(s.i));
  const { radius, badge } = pinMetrics(size.width);
  const spots = positionPins(pins, size.width, size.height, radius, badge);
  return <div ref={layer} className={styles.markers} data-compact={radius < 22}>
    <svg aria-hidden="true">
      {pins.map((s, j) => <line key={s.i} x1={`${s.x}%`} y1={`${s.y}%`} x2={spots[j].x} y2={spots[j].y} />)}
    </svg>
    {pins.map((s, j) => {
      const mark = done.includes(s.i) ? "✓" : s.kind === "boss" ? "" : `×${s.units.reduce((total, unit) => total + unit.count, 0)}`;
      return <button type="button" key={s.i} className={styles.pin}
      style={{ left: spots[j].x, top: spots[j].y, width: radius * 2, height: radius * 2 }}
      title={label(s)} aria-label={`${s.i + 1}${mark}. ${label(s)}`} aria-pressed={active === s.i}
      data-danger={flags[s.i].danger} data-boss={s.kind === "boss" ? "" : undefined} data-pull-index={s.i} data-cleared={done.includes(s.i)} onClick={() => select(s.i)}>
      <strong>{s.i + 1}</strong>
      <span aria-hidden="true">{mark || <BossIcon size={12} />}</span>
      </button>;
    })}
  </div>;
}
