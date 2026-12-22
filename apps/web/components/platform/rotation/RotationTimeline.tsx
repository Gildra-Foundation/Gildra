"use client";

import { memo, useMemo, useState } from "react";
import type { Lang } from "@/lib/i18n";
import { rotationT as t } from "@/lib/platform/rotation/rotationDictionary";
import type { RotationAbility, RotationSimulationResult } from "@/lib/platform/rotation/types";
import { AbilityIcon } from "./AbilityIcon";
import styles from "./rotationLab.module.css";
import { rotationTimelineCopy } from "./rotationTimelineCopy";

const stamp = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
const position = (time: number, length: number) => `${Math.min(100, Math.max(0, (time / length) * 100))}%`;

const TimelineTracks = memo(function TimelineTracks({ result, abilities, lang, onCursor }: {
  result: RotationSimulationResult;
  abilities: RotationAbility[];
  lang: Lang;
  onCursor: (time: number) => void;
}) {
  const tr = t(lang);
  const byId = useMemo(() => new Map(abilities.map((ability) => [ability.id, ability])), [abilities]);
  const globalCasts = useMemo(() => result.casts.filter((cast) => cast.lane === "global"), [result.casts]);
  const majorCasts = useMemo(() => result.casts.filter((cast) => cast.lane === "major"), [result.casts]);
  const procCasts = useMemo(() => result.casts.filter((cast) => cast.lane === "proc"), [result.casts]);
  const ragePoints = useMemo(() => result.rage.map((point) => `${(point.time / result.fightLengthSeconds) * 1000},${116 - point.value}`).join(" "), [result.rage, result.fightLengthSeconds]);
  const resourceLabel = result.resourceLabel ?? rotationTimelineCopy[lang].resource;

  return <>
    <div className={styles.lane} data-lane="cast"><b>{tr("Global cooldowns")}</b><div>{globalCasts.map((cast) => { const ability = byId.get(cast.abilityId); return ability ? <button key={cast.id} style={{ left: position(cast.time, result.fightLengthSeconds) }} onClick={() => onCursor(cast.time)} aria-label={`${ability.name} ${stamp(cast.time)}`} title={`${ability.name} · ${stamp(cast.time)}`}><AbilityIcon ability={ability} size="sm" /></button> : null; })}</div></div>
    <div className={styles.lane} data-lane="major"><b>{tr("Major cooldowns")}</b><div>{majorCasts.map((cast) => { const ability = byId.get(cast.abilityId); return ability ? <button key={cast.id} style={{ left: position(cast.time, result.fightLengthSeconds), width: `${((cast.duration ?? 5) / result.fightLengthSeconds) * 100}%` }} onClick={() => onCursor(cast.time)}><AbilityIcon ability={ability} size="sm" /><span>{ability.name}<small>{cast.duration} {rotationTimelineCopy[lang].unitS}</small></span></button> : null; })}</div></div>
    <div className={styles.lane} data-lane="proc"><b>{tr("Procs")}</b><div>{result.procs?.length ? result.procs.map((proc) => <button key={proc.id} style={{ left: position(proc.time, result.fightLengthSeconds), width: `${Math.max(.8, (proc.duration / result.fightLengthSeconds) * 100)}%` }} onClick={() => onCursor(proc.time)} aria-label={`${proc.name} ${stamp(proc.time)}`} title={`${proc.name} · ${proc.duration} ${rotationTimelineCopy[lang].unitS}`}><span>{proc.name}</span></button>) : procCasts.map((cast) => { const ability = byId.get(cast.abilityId); return ability ? <button key={cast.id} style={{ left: position(cast.time, result.fightLengthSeconds) }} onClick={() => onCursor(cast.time)} aria-label={`${ability.name} · ${tr("Proc")} ${stamp(cast.time)}`} title={`${ability.name} · ${tr("Proc")} · ${stamp(cast.time)}`}><AbilityIcon ability={ability} size="sm" /></button> : null; })}</div></div>
    <div className={styles.lane} data-lane="resource"><b>{resourceLabel}</b><div><svg viewBox="0 0 1000 120" preserveAspectRatio="none" role="img" aria-label={`${resourceLabel}: ${tr("Resource over time")}`}><line x1="0" x2="1000" y1="16" y2="16" /><line x1="0" x2="1000" y1="66" y2="66" /><line x1="0" x2="1000" y1="116" y2="116" /><polyline points={ragePoints} /></svg></div></div>
    <div className={styles.lane} data-lane="uptime"><b>{tr("Priority Uptime")}</b><div><span style={{ width: `${result.enrageUptime}%` }}>{result.enrageUptime}%</span></div></div>
  </>;
});

export default function RotationTimeline({ result, abilities, lang, cursor, onCursor }: {
  result: RotationSimulationResult;
  abilities: RotationAbility[];
  lang: Lang;
  cursor: number;
  onCursor: (time: number) => void;
}) {
  const tr = t(lang);
  const [zoom, setZoom] = useState<"fit" | "60" | "30">("fit");
  const byId = useMemo(() => new Map(abilities.map((ability) => [ability.id, ability])), [abilities]);
  const ticks = Array.from({ length: 9 }, (_, index) => Math.round((result.fightLengthSeconds / 8) * index));
  const canvasWidth = zoom === "fit" ? "100%" : zoom === "60" ? `${Math.max(100, (result.fightLengthSeconds / 60) * 100)}%` : `${Math.max(100, (result.fightLengthSeconds / 30) * 100)}%`;
  const sortedCasts = useMemo(() => [...result.casts].sort((a, b) => a.time - b.time), [result.casts]);
  const selectedCast = useMemo(() => {
    if (!sortedCasts.length) return null;
    let low = 0;
    let high = sortedCasts.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (sortedCasts[middle].time < cursor) low = middle + 1;
      else high = middle;
    }
    const before = sortedCasts[Math.max(0, low - 1)];
    const after = sortedCasts[Math.min(sortedCasts.length - 1, low)];
    return Math.abs(before.time - cursor) <= Math.abs(after.time - cursor) ? before : after;
  }, [cursor, sortedCasts]);
  const selectedAbility = selectedCast ? byId.get(selectedCast.abilityId) : null;

  return (
    <section id="rotation-timeline" className={`${styles.panel} ${styles.timeline}`} aria-labelledby="timeline-title">
      <header className={styles.panelHeader}>
        <h2 id="timeline-title">{tr("Simulation timeline")}</h2>
        <div className={styles.segments} role="group" aria-label={tr("Timeline scale")}>{(["fit", "60", "30"] as const).map((value) => <button key={value} type="button" aria-pressed={zoom === value} onClick={() => setZoom(value)}>{value === "fit" ? tr("Full fight") : `${value} ${rotationTimelineCopy[lang].unitS}`}</button>)}</div>
      </header>
      <div className={styles.scroller}>
        <div style={{ width: canvasWidth }}>
          <div className={styles.axis}><span aria-hidden="true" /><div>{ticks.map((tick) => <time key={tick} style={{ left: position(tick, result.fightLengthSeconds) }}>{stamp(tick)}</time>)}</div></div>
          <div className={styles.lanes}>
            <div className={styles.cursor} aria-hidden="true"><i style={{ left: position(cursor, result.fightLengthSeconds) }} /></div>
            <div className={styles.lane} data-lane="boss"><b>{tr("Boss events")}</b><div>{result.bossEvents.map((event, index) => <button key={`${event.label}-${index}`} data-tone={event.tone} style={{ left: position(event.time, result.fightLengthSeconds), width: `${(event.duration / result.fightLengthSeconds) * 100}%` }} onClick={() => onCursor(event.time)}>{tr(event.label)}</button>)}</div></div>
            <TimelineTracks result={result} abilities={abilities} lang={lang} onCursor={onCursor} />
          </div>
        </div>
      </div>
      <footer className={styles.scrubber}>
        <time>{stamp(cursor)}</time>
        <input aria-label={tr("Timeline cursor")} type="range" min="0" max={result.fightLengthSeconds} step="1" value={cursor} onChange={(event) => onCursor(Number(event.target.value))} />
        {selectedAbility ? <span aria-live="polite"><AbilityIcon ability={selectedAbility} size="sm" /><strong>{selectedAbility.name}</strong></span> : null}
      </footer>
    </section>
  );
}
