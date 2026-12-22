"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Layers, LockKeyhole } from "lucide-react";
import { EntranceIcon, RouteIcon } from "@gildra/atlas-ui/icons/game";
import type { Lang } from "@/lib/i18n-paths";
import { MapViewport } from "../../shared/dungeons/foreverMap/MapViewport";
import { foreverFrame } from "../../shared/frames/paintedFrames";
import { mapCopy } from "../../shared/dungeons/foreverMap/mapCopy";
import { pinMetrics, positionPins } from "../../shared/dungeons/foreverMap/positionPins";
import map from "../../shared/dungeons/foreverMap/map.module.css";
import { updateGuide, useGuideQuery } from "../guideQuery";
import { raidEncounters } from "../instanceData";
import { approaches } from "./approaches";
import { bossOrder, connections, floors, stops } from "./interiors";
import type { RaidId } from "./raidInfo";
import { routeCopy } from "./routeCopy";
import { tactics } from "./tactics";
import s from "./raid.module.css";

const base = "/images/wow/forever/raids/interior/";
const gate = { x: 65.5, y: 53 };
const doors: Record<RaidId, [floor: number, x: number, y: number][]> = {
  "barrow-deeps": [[0, 27.6, 64.9], [0, 22.9, 26], [0, 47.6, 86.3]],
  "hyjal-summit": [[0, 31, 50]],
  "onyxias-lair": [[0, 34, 21]],
};
type Pin = { x: number; y: number; label: string; sign: ReactNode; boss?: boolean; active?: boolean; go?: () => void };

/** The floor plan with the bosses in walking order; the chosen one opens its way in and its first pull. */
export function RaidRoute({ slug, lang }: { slug: RaidId; lang: Lang }) {
  const c = routeCopy[lang];
  const order = bossOrder(slug);
  const requested = Number(useGuideQuery().get("boss")) - 1;
  const index = raidEncounters[slug][requested] ? requested : order[0];
  const stop = stops[slug].find(([boss]) => boss === index);
  const [lines, trace] = useState(true);
  const floor = stop?.[1] ?? 0;
  const page = floors[slug][floor];
  const label = (boss: number) => lang === "ru" ? tactics[raidEncounters[slug][boss]].ru : raidEncounters[slug][boss];
  const select = (boss: number) => updateGuide({ boss: String(boss + 1) }, "route");
  const change = (to: number) => select(stops[slug].find(([, at]) => at === to)![0]);
  const gated = order.filter(boss => !stops[slug].some(([at]) => at === boss));
  const pins: Pin[] = [
    ...stops[slug].flatMap(([boss, at, x, y]) => at === floor ? [{ x, y, label: label(boss), sign: order.indexOf(boss) + 1, boss: true, active: boss === index, go: () => select(boss) }] : []),
    ...(gated.length ? [{ ...gate, label: c.gate, sign: <LockKeyhole size={16} />, active: !stop, go: () => select(gated[0]) }] : []),
    ...(floors[slug].length > 1 ? connections.flatMap(([at, x, y, to]) => at === floor ? [{ x, y, label: floors[slug][to][lang], sign: to > at ? <ArrowDown size={16} /> : <ArrowUp size={16} />, go: () => change(to) }] : []) : []),
    ...doors[slug].flatMap(([at, x, y], i) => at === floor ? [{ x, y, label: doors[slug].length > 1 ? c.starts[i] : c.start, sign: <EntranceIcon size={16} /> }] : []),
  ];
  return <div className={`${map.workspace} ${s.route}`}>
    <MapViewport key={page.art} frame={foreverFrame(slug, 22)} src={base + page.art} width={1024} height={683} label={page[lang]} lang={lang} showOriginal={false}
      activePoint={stop ? { x: stop[2], y: stop[3] } : gate}
      tools={<>
        {floors[slug].length > 1 && <label className={map.floor}><Layers size={16} aria-hidden="true" />
          <select aria-label={c.floor} value={floor} onChange={event => change(Number(event.target.value))}>
            {floors[slug].map((entry, i) => <option key={entry.art} value={i}>{entry[lang]}</option>)}
          </select>
        </label>}
        {page.overlay && <button type="button" aria-pressed={lines} title={mapCopy[lang].route} aria-label={c.path} onClick={() => trace(!lines)}><RouteIcon size={18} /></button>}
      </>}>
      {lines && page.overlay && <span className={s.lines} style={{ backgroundImage: `url(${base + page.overlay}.svg)` }} />}
      <Markers pins={pins} />
    </MapViewport>
    <ol className={s.stops}>{order.map((boss, i) => {
      const [where, pull] = approaches[raidEncounters[slug][boss]][lang];
      const open = boss === index;
      return <li key={boss} data-open={open}>
        <button type="button" aria-expanded={open} aria-controls={`stop-${boss + 1}`} onClick={() => select(boss)}>
          <b>{i + 1}</b>{label(boss)}{gated.includes(boss) && <LockKeyhole size={16} aria-label={c.gate} />}
        </button>
        <div id={`stop-${boss + 1}`} hidden={!open}>
          <p>{where}</p><p>{pull}</p>
          <a href={`#boss-${boss + 1}`}>{c.tactics}</a>
        </div>
      </li>;
    })}</ol>
  </div>;
}

function Markers({ pins }: { pins: Pin[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, measure] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => measure(entry.contentRect));
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  const { radius, badge } = pinMetrics(size.width);
  const spots = positionPins(pins, size.width, size.height, radius, badge);
  return <div ref={ref} className={map.markers} data-compact={radius < 22}>
    <svg aria-hidden="true">{pins.map((pin, i) => <line key={i} x1={`${pin.x}%`} y1={`${pin.y}%`} x2={spots[i].x} y2={spots[i].y} />)}</svg>
    {pins.map((pin, i) => {
      const style = { left: spots[i].x, top: spots[i].y, width: radius * 2, height: radius * 2 };
      return pin.go ? <button type="button" key={pin.label} className={map.pin} data-boss={pin.boss ? "" : undefined} aria-pressed={Boolean(pin.active)}
        aria-label={pin.label} title={pin.label} onClick={pin.go} style={style}><strong>{pin.sign}</strong></button>
        : <span key={pin.label} className={map.pin} role="img" aria-label={pin.label} title={pin.label} style={style}>{pin.sign}</span>;
    })}
  </div>;
}
