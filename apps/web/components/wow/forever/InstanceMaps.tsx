"use client";
import { GuideValue } from "./shared/GuideValue";
import { archiveComparison, openingSamples, locationCaution } from "./map/encounterStarts";
import { RouteLines } from "./map/RouteLines";
import { DungeonQuest } from "./DungeonQuest";
import { dungeonCopy } from "../shared/dungeons/dungeonCopy";
import { DungeonSync } from "../shared/dungeons/DungeonSync";
import { encounterStart, positionSource, layers, nearby, type Layer, type flag } from "./map/layers";
import { AbilityTip, UnitFacts } from "./DungeonIntel";
import { RunControls } from "../shared/dungeons/RunControls";
import { useRun, usePartyRole } from "../shared/dungeons/useDungeonSave";
import { lessMotion } from "@gildra/atlas-ui/motionPreference";
import { DungeonModel } from "./DungeonModel";
import { DungeonPortrait } from "../shared/dungeons/DungeonPortrait";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Link2, Check, Skull, Route, Crosshair } from "lucide-react";
import { AtlasTabs } from "@gildra/atlas-ui/AtlasTabs";
import { AtlasSegmented } from "@gildra/atlas-ui/AtlasSegmented";
import type { Lang } from "@/lib/i18n-paths";
import { roleAdvice } from "./map/roleAdviceCopy";
import { MapViewport } from "../shared/dungeons/foreverMap/MapViewport";
import { pinMetrics, positionPins } from "../shared/dungeons/foreverMap/positionPins";
import { mapCopy } from "../shared/dungeons/foreverMap/mapCopy";
import { navigateDungeon, readDungeonLocation, useDungeonLocation } from "./map/navigation";
import type { Stop } from "./map/pullModel";
import { dungeonGuideCopy } from "./dungeonGuideCopy";
import styles from "../shared/dungeons/foreverMap/map.module.css";

export type InstanceMap = { src: string; width: number; height: number; lines?: string[]; label?: Partial<Record<Lang, string>> };
const label = (stop: Stop) => stop.units.map(u => (u.count > 1 ? u.count + " × " : "") + u.label).join(" · ");

export function InstanceMaps({ flags, slug, maps, stops, lang, name, credit }: {
  flags: ReturnType<typeof flag>[]; slug: string; credit?: string; maps: InstanceMap[]; stops: Stop[]; lang: Lang; name: string;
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
  const sample = active && encounterStart(slug, active);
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
      const controls = Array.from(node.querySelectorAll<HTMLElement>("button:enabled, a[href], [tabindex]"))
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
  const archives = active && archiveComparison(slug, active);
  const fights = active && openingSamples(slug, active);
  const [inspection, setInspection] = useState<{ pull: number; sample: number; slug: string; archive?: boolean }>();
  if (inspection && (inspection.pull !== index || inspection.slug !== slug)) setInspection(undefined);
  const archive = inspection?.archive;
  const openings = archive ? archives : fights;
  const cursor = inspection?.sample;
  const opening = cursor !== undefined ? openings?.[cursor] : undefined;
  const copy = dungeonCopy[lang];
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const row = strip.current;
    const item = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && item) row.scrollTo({ left: item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2, behavior: lessMotion() ? "instant" : "smooth" });
  }, [index, layer]);
  useEffect(() => {
    if (window.location.hash.match(/^#(pull-|map-floor-)\d+$/)) root.current?.scrollIntoView({ block: "start" });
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
  const floorName = (map: InstanceMap, i: number) => map.label?.[lang] ?? `${t.floor} ${i + 1}`;
  function content(map: InstanceMap, i: number) {
    return <MapViewport key={map.src} src={map.src} width={map.width} height={map.height}
      label={`${name} · ${floorName(map, i)}`} lang={lang} activePoint={opening ? { x: opening[1], y: opening[2] } : active?.floor === i + 1 ? active : undefined}
      tools={<>
        {!!map.lines?.length && !opening && <button type="button" aria-pressed={showRoute} title={t.route} aria-label={t.route}
          onClick={() => setShowRoute(value => !value)}><Route /></button>}
        <button type="button" aria-label={t.share} title={t.share} onClick={async () => {
        const link = new URL(window.location.href);
        link.searchParams.set("mapFloor", String(i + 1));
        link.hash = active ? `pull-${index + 1}` : `map-floor-${i + 1}`;
        try {
          await navigator.clipboard.writeText(link.href);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1600);
        } catch { window.prompt(t.share, link.href); }
      }}>{copied ? <Check /> : <Link2 />}</button></>}>
      {opening && openings ? <div className={styles.glowLayer} aria-hidden="true">
        {openings.map(([build, x, y], j) => <span key={j} className={styles.sighting}
          data-observation={archive ? undefined : build} data-archive={archive ? build : undefined} data-selected={cursor === j} style={{ left: x + "%", top: y + "%" }} />)}
      </div> : <>
        {showRoute && <RouteLines map={map} patrol={active?.floor === i + 1 ? active.patrol : undefined} />}
        {active?.floor === i + 1 && <span className={styles.glowLayer} aria-hidden="true">
          <span className={styles.spot} style={{ left: active.x + "%", top: active.y + "%" }} />
        </span>}
        <Markers visible={visible} flags={flags} done={run.done} stops={stops} floor={i + 1} active={index} select={select} />
      </>}
    </MapViewport>;
  }
  return <div ref={root} role={expanded ? "dialog" : undefined} aria-modal={expanded || undefined}
    aria-label={expanded ? name : undefined} className={styles.atlas} data-instance-map data-floor={floor} data-expanded={expanded}>
    <RunControls title={name} bosses={stops.filter(s => s.kind === "boss").length}
      slug={slug} ru={lang === "ru"} total={stops.length} index={index} visible={visible}
      next={select} expanded={expanded} expand={() => setExpanded(!expanded)} />
    <DungeonSync key={slug} slug={slug} ru={lang === "ru"} total={stops.length} />
    <div className={styles.layers}>
      {(Object.keys(layers) as Layer[]).map(key => {
        const count = key === "all" ? stops.length : flags.filter(f => f[key]).length;
        return count > 0 && <button key={key} type="button" aria-pressed={key === layer} onClick={() => changeLayer(key)}>
          {layers[key][lang === "ru" ? 1 : 0]} · {count}
        </button>;
      })}
    </div>
    <nav ref={strip} className={styles.strip} aria-label={c.pulls} data-pull-strip>
      {stops.map((stop, i) => visible.includes(i) && <button key={i} type="button" data-pull-choice={i} data-cleared={run.done.includes(i)}
        aria-pressed={i === index} title={label(stop)} onClick={() => select(i)}>
        <b>{i + 1}</b>
        <span>{stop.units[0].label}</span>
      </button>)}
    </nav>
    <div className={styles.workspace}>
      <div className={styles.root}>
        {maps.length === 1 ? content(maps[0], 0) : <AtlasTabs label={t.map} value={String(floor)}
          onChange={id => navigateDungeon(`#map-floor-${id}`, Number(id))}
          tabs={maps.map((map, i) => ({ id: String(i + 1), label: floorName(map, i), content: floor === i + 1 ? content(map, i) : null }))} />}
        {(archives || fights) && active && <div className={styles.observations}>
          <div className={styles.controls}>
            {archives && !opening && <button type="button" className={styles.inspect}
              onClick={() => setInspection({ slug, pull: index, sample: 0, archive: true })}>
              <Crosshair aria-hidden="true" />{copy.compareArchives}
            </button>}
            {(opening || fights) && <button type="button" className={styles.inspect} aria-pressed={!!opening}
              onClick={() => setInspection(opening ? undefined : { slug, pull: index, sample: (fights?.length ?? 1) - 1 })}>
              <Crosshair aria-hidden="true" />{opening ? copy.backToPulls : copy.fightLocations}
            </button>}
            {opening && openings && cursor !== undefined && openings.length > 1 && <>
              <button type="button" aria-label={copy.previousLocation}
                onClick={() => setInspection({ slug, pull: index, archive, sample: (cursor + openings.length - 1) % openings.length })}><ChevronLeft /></button>
              <span><GuideValue>{cursor + 1} / {openings.length}</GuideValue></span>
              <button type="button" aria-label={copy.nextLocation}
                onClick={() => setInspection({ slug, pull: index, archive, sample: (cursor + 1) % openings.length })}><ChevronRight /></button>
            </>}
          </div>
          {opening && <>
            <output className={styles.reading} aria-live="polite">
              <strong>{active.units[0].label}</strong> · {archive ? opening[0] : `${copy.clientBuild} 1.60.1.${opening[0]}`} · X {opening[1].toLocaleString(lang)}% · Y {opening[2].toLocaleString(lang)}%
            </output>
            <small>{archive ? (slug === "razorfen-downs" ? copy.rareArchive : copy.archiveDisclaimer) : `${copy.locationNote} · Efficient Games · CC BY 4.0`}</small>
          </>}
        </div>}
        {credit && <small><a href={`https://sreyesmaps.com/mapas/${credit}`} target="_blank" rel="noreferrer">© Santiago Reyes</a></small>}
      </div>
      <aside className={styles.panel} data-testid="pull-selected-panel">
        <header className={styles.head}>
          <h3 aria-live="polite">{active ? <>{t.pull} <GuideValue>{index + 1} / {stops.length}</GuideValue></> : floorName(maps[floor - 1], floor - 1)}</h3>
          <button type="button" disabled={previous === undefined} onClick={() => select(previous!)} aria-label={t.prev}><ChevronLeft /></button>
          <button type="button" disabled={following === undefined} onClick={() => select(following!)} aria-label={t.next}><ChevronRight /></button>
        </header>
        {active && <AtlasSegmented aria-label={c.role} size="sm" fullWidth value={role} onValueChange={setRole}
          options={([ "all", "tank", "healer", "dps" ] as const).map(value => ({ value, label: c[value] }))} />}
        {!active ? <p>{t.transit}</p> : <div key={index} className={styles.details}>
          <small>{t[active.kind]}{flags[index].danger && " · ⚠ " + layers.danger[lang === "ru" ? 1 : 0]}</small>
          <p><small>{sample?.event ? dungeonCopy[lang].eventMarker : dungeonCopy[lang][positionSource(slug, active)]}
            {sample && <span data-start-samples={sample.total}> · {sample.nearby}/{sample.total}. {sample.event ? dungeonCopy[lang].eventSource : dungeonCopy[lang].mobileBoss}</span>}
          </small></p>
          {caution && <p className={styles.patrolNote}>{caution}</p>}
          {active.patrol && !opening && <p className={styles.patrolNote}>{showRoute ? dungeonCopy[lang].patrolVisible : dungeonCopy[lang].patrolHidden}</p>}
          {nearby(active).map(q => <DungeonQuest key={q.url} quest={q} lang={lang} />)}
          <div aria-live="polite">{role !== "all" && <p data-role-advice={role}><strong>{c[role]} · </strong>{roleAdvice(active.units[0].name, role, lang, active)}</p>}</div>
          {active.notes.map(note => <p key={note}>{note}</p>)}
          {active.units.map(unit => <section key={unit.label}>
            <h4><DungeonPortrait src={unit.portrait} size={48} shape="circle" />{unit.count > 1 && `${unit.count} × `}{unit.label}
              <DungeonModel name={unit.name} label={unit.label} lang={lang} portrait={unit.portrait} />
            </h4>
            <UnitFacts name={unit.name} lang={lang} />
            {unit.skills.slice().sort((a,b) => Number(b.roles.includes(role)) - Number(a.roles.includes(role))).map(skill =>
              <div key={skill.label} className={styles.skill} data-match={skill.roles.includes(role)}>
                <strong>
                  {skill.icons.map((icon, i) => <AbilityTip key={i} name={unit.name} ability={skill.ability.split(" · ")[i]} lang={lang} advice={skill.advice} icon={icon} />)}
                  <span>{skill.label}</span>
                </strong>
                <p>{skill.advice}</p>
              </div>)}
          </section>)}
          {active.encounter && <a onClick={() => setExpanded(false)} href={`#encounter-${active.encounter}`}>{t.fight} ↓</a>}
        </div>}
      </aside>
    </div>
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
    {pins.map((s, j) => <button type="button" key={s.i} className={styles.pin}
      style={{ left: spots[j].x, top: spots[j].y, width: radius * 2, height: radius * 2 }}
      title={label(s)} aria-label={`${s.i + 1}. ${label(s)}`} aria-pressed={active === s.i}
      data-danger={flags[s.i].danger} data-pull-index={s.i} data-cleared={done.includes(s.i)} onClick={() => select(s.i)}>
      <strong>{s.i + 1}</strong>
      <span aria-hidden="true">{done.includes(s.i) ? "✓" : s.kind === "boss" ? <Skull size={12} /> : `×${s.units.reduce((total, unit) => total + unit.count, 0)}`}</span>
    </button>)}
  </div>;
}
