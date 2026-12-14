"use client";
import { MapViewport } from "../../shared/dungeons/foreverMap/MapViewport";
import { useDungeonLocation } from "../../shared/dungeons/useDungeonLocation";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, DoorOpen, LockKeyhole, Expand, X, Route } from "lucide-react";
import { AtlasSection } from "@/components/atlas";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import type { Lang } from "@/lib/i18n-paths";
import { ForeverPanel } from "../shared";
import { chapter } from "../ChapterTitle";
import { raidEncounters } from "../instanceData";
import { tactics } from "./tactics";
import { raidCopy } from "./raidCopy";
import type { RaidId } from "./raidInfo";
import { routeCopy } from "./routeCopy";
import { floors, stops, connections } from "./interiors";
import { packs } from "./packs";
import { instanceArt } from "../instanceArt";
import { DungeonModel } from "../../shared/dungeons/DungeonModel";
import { approaches } from "./approaches";
import s from "./interior.module.css";

const base = "/images/wow/forever/raids/interior/";
const at = (x: number, y: number) => ({ left: x + "%", top: y + "%" });

export function RaidInterior({ slug, index, lang, select }: {
  slug: RaidId; index: number; lang: Lang; select: (i: number, hash: string) => void;
}) {
  const c = routeCopy[lang];
  const location = useDungeonLocation();
  useEffect(() => {
    const id = location.split("#")[1];
    if (!/^pack-\d+$/.test(id)) return;
    const pack = document.getElementById(id);
    if (pack instanceof HTMLDetailsElement) {
      pack.open = true;
      pack.scrollIntoView({ block: "start" });
    }
  }, [location]);
  const dialog = useRef<HTMLDialogElement>(null);
  const [expanded, expand] = useState(false);
  const [lines, trace] = useState(true);
  const pages = floors[slug];
  const route = stops[slug];
  const step = route.findIndex(([i]) => i === index);
  const floor = route[step]?.[1] ?? 0;
  const page = pages[floor];
  const roster = raidEncounters[slug];
  const label = (i: number) => lang === "ru" ? tactics[roster[i]].ru : roster[i];
  const move = (i: number) => select(i, "route");
  const change = (f: number) => move(route.find(([,n]) => n === f)![0]);
  const barrow = slug === "barrow-deeps";
  // The gate unlock steps have no confirmed boss coordinates.
  const sequence = [...route.map(([i]) => i), ...(barrow ? [6, 5, 7] : [])];
  const current = sequence.indexOf(index);
  const starts = barrow ? [[27.6,64.9],[22.9,26],[47.6,86.3]] : slug === "onyxias-lair" ? [[34,21]] : floor === 0 ? [[31,50]] : [];
  const plan = <div className={s.chart} data-floor={floor}>
    <MapViewport key={page.art} src={base + page.art} width={1024} height={683} label={page[lang]} lang={lang}
      activePoint={step >= 0 ? { x: route[step][2], y: route[step][3] } : { x: 65.5, y: 53 }}>
    <div className={s.plan}>
    {lines && page.overlay && <span className={s.line} style={{ backgroundImage: "url(" + base + page.overlay + ".svg)" }} />}
    {starts.map(([x,y],i) => <span className={s.door} style={at(x,y)} key={i} title={barrow ? c.starts[i] : c.start}><DoorOpen /></span>)}
    {pages.length > 1 && connections.map(([f,x,y,to]) => f === floor &&
      <button key={to} className={s.exit} style={at(x,y)} aria-label={pages[to][lang]} title={pages[to][lang]}
        onClick={() => change(to)}>{to > f ? <ArrowDown /> : <ArrowUp />}</button>)}
    {barrow && <button className={s.gate} style={at(65.5,53)} title={c.gate} aria-label={c.gate} aria-pressed={step < 0} onClick={() => move(6)}><LockKeyhole /></button>}
    {route.map(([i,f,x,y],n) => f === floor &&
      <button className={s.point} key={i} aria-label={label(i)} title={label(i)} aria-pressed={i === index}
        onClick={() => move(i)} style={at(x,y)}>{n+1}</button>)}
    </div>
    </MapViewport>
  </div>;
  const controls = <div className={s.tabs}>
    {pages.length > 1 && pages.map((p,f) => <AtlasButton key={p.art} size="sm" aria-pressed={floor === f} onClick={() => change(f)}>{p[lang]}</AtlasButton>)}
    {page.overlay && <AtlasButton size="sm" aria-pressed={lines} icon={<Route />} onClick={() => trace(!lines)}>{c.path}</AtlasButton>}
  </div>;
  const jump = <a href="#bosses" className={s.jump} onClick={() => dialog.current?.close()}>{c.tactics} →</a>;
  const notes = approaches[roster[index]][lang];
  const navigation = <div className={s.navigation}>
    <AtlasButton size="sm" disabled={current <= 0} onClick={() => move(sequence[current-1])}>← {c.previous}</AtlasButton>
    <strong>{step >= 0 ? step + 1 + " / " + route.length : c.gate + " · " + (current - route.length + 1) + "/3"}</strong>
    <AtlasButton size="sm" disabled={current === sequence.length - 1} onClick={() => move(sequence[current+1])}>{c.next} →</AtlasButton>
  </div>;
  return <AtlasSection id="route" title={chapter("route", c.inside)}>
    <ForeverPanel>
      <div className={s.layout}>
        <div>
          <div className={s.bar}>{controls}<AtlasButton size="sm" aria-haspopup="dialog" aria-label={raidCopy[lang].zoom} onClick={() => {
            dialog.current?.showModal();
            expand(true);
          }}><Expand /></AtlasButton></div>
          {plan}
          {sequence.length > 1 && navigation}
          <small>{c.routeNote}</small>
          {barrow && <div className={s.legend}>{c.starts.map((name,i) => <span key={name}><DoorOpen />{["↙", "↖", "↓"][i]} {name}</span>)}</div>}
        </div>
        <div className={s.brief} aria-live="polite">
          <small>{step < 0 ? c.gate : page[lang]}</small>
          <h3>{label(index)}</h3>
          {step < 0 && <p>{c.noPosition}</p>}
          <h4>{step < 0 ? c.access : c.where}</h4><p>{notes[0]}</p>
          <h4>{step < 0 ? c.before : c.pull}</h4><p>{notes[1]}</p>
          {jump}
        </div>
      </div>
      <div id="enemies" className={s.packs}>
        <h3>{c.packs}</h3>
        <div>
          {packs[slug].map((pack, i) => {
            const [name, pull, priority] = pack[lang];
            return <details id={`pack-${i + 1}`} key={pack.en[0]}>
              <summary>{name}</summary>
              <p><strong>{c.pull}</strong> {pull}</p>
              <p><strong>{c.priority}</strong> {priority}</p>
              <div><DungeonModel name={pack.en[0]} label={name} lang={lang} portrait={instanceArt(slug)!.src}
                classic={{ displays: pack.displays, reference: true }} />
                <small>{raidCopy[lang].typeOnly}</small></div>
            </details>;
          })}
        </div>
      </div>
      <div className={s.credit}><a href="https://github.com/Checkov23/ForeverDungeonRoutes" rel="noreferrer" target="_blank">{c.source} · ForeverDungeonRoutes</a> · <a href={base+"source.zip"} download>{c.archive} · GPL v3+</a></div>
      <dialog ref={dialog} onClose={() => expand(false)} className={s.modal} aria-label={c.inside}>
        <div className={s.bar}><strong>{label(index)}</strong><AtlasButton size="sm" aria-label={raidCopy[lang].close} onClick={() => dialog.current?.close()}><X /></AtlasButton></div>
        {controls}
        {expanded && <div className={s.scroll}>{plan}</div>}
        {sequence.length > 1 && navigation}
        <p>{notes[0]}</p><p>{notes[1]}</p>
        {tactics[roster[index]].notes?.map((row, i) => <p key={i}>
          <strong>{(slug === "onyxias-lair" ? c.phases : c.roles)[i]}</strong> · {row[lang === "ru" ? 1 : 0]}
        </p>)}
        {jump}
      </dialog>
    </ForeverPanel>
  </AtlasSection>;
}
