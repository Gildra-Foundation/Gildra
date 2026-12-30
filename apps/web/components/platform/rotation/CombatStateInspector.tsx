"use client";

import { useMemo } from "react";
import type { Lang } from "@/lib/i18n";
import { rotationT as t } from "@/lib/platform/rotation/rotationDictionary";
import type { RotationResourceTrack, RotationSimulationResult } from "@/lib/platform/rotation/types";
import styles from "./rotationLab.module.css";
import { combatStateInspectorCopy } from "./combatStateInspectorCopy";

const stamp = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

function resourceAt(track: RotationResourceTrack, cursor: number) {
  if (!track.points.length) return 0;
  let low = 0;
  let high = track.points.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (track.points[middle].time < cursor) low = middle + 1;
    else high = middle;
  }
  const before = track.points[Math.max(0, low - 1)];
  const after = track.points[Math.min(track.points.length - 1, low)];
  const point = Math.abs(before.time - cursor) <= Math.abs(after.time - cursor) ? before : after;
  return point ? Math.round((point.value / 100) * track.maximum) : 0;
}

/** Lists that move the timeline: what went wrong, cooldown uses, buff windows, and the resources at the chosen second. */
export function CombatStateInspector({ result, lang, cursor, onCursor, onFinding }: {
  result: RotationSimulationResult;
  lang: Lang;
  cursor: number;
  onCursor: (time: number) => void;
  onFinding: (time: number) => void;
}) {
  const tr = t(lang);
  const copy = combatStateInspectorCopy[lang];
  const resources = result.resources ?? [];
  const cooldowns = result.cooldowns ?? [];
  const procGroups = useMemo(() => [...(result.procs ?? []).reduce((groups, proc) => {
    const current = groups.get(proc.name) ?? { name: proc.name, firstTime: proc.time, count: 0, duration: 0 };
    current.count += 1;
    current.duration += proc.duration;
    current.firstTime = Math.min(current.firstTime, proc.time);
    groups.set(proc.name, current);
    return groups;
  }, new Map<string, { name: string; firstTime: number; count: number; duration: number }>()).values()].sort((left, right) => left.firstTime - right.firstTime), [result.procs]);

  return <div className={styles.details}>
    <section className={styles.panel} aria-labelledby="findings-title">
      <h3 id="findings-title">{tr("Lab findings")}</h3>
      {result.findings.length ? <ul className={styles.rows}>{result.findings.map((finding) => <li key={finding.id}>
        <button type="button" aria-pressed={cursor === finding.time} data-severity={finding.severity} onClick={() => onFinding(finding.time)}><span><strong>{tr(finding.title)}</strong><small>{tr(finding.detail)}</small></span><time>{stamp(finding.time)}</time></button>
      </li>)}</ul> : <p className={styles.muted}>{tr("No critical findings in this run.")}</p>}
    </section>

    {resources.length ? <section className={styles.panel} aria-labelledby="resource-state-title">
      <h3 id="resource-state-title">{copy.resourcesAt(stamp(cursor))}</h3>
      <ul className={styles.rows}>{resources.map((resource) => {
        const current = resourceAt(resource, cursor);
        return <li key={resource.key}><div>
          <span><strong>{resource.label}</strong><small>{copy.average} {resource.average} · {copy.peak} {resource.peak} · {copy.efficiency} {resource.efficiency}%</small></span>
          <b>{current} / {resource.maximum}</b>
          <meter min={0} max={resource.maximum || 1} value={current} aria-label={resource.label} />
        </div></li>;
      })}</ul>
    </section> : null}

    {cooldowns.length ? <section className={styles.panel} aria-labelledby="cooldown-state-title">
      <h3 id="cooldown-state-title">{copy.cooldowns}</h3>
      <ul className={styles.rows}>{cooldowns.map((cooldown) => <li key={cooldown.abilityId}><div>
        <span><strong>{cooldown.name}</strong><small>{cooldown.duration ? `${copy.unitCd} ≈ ${cooldown.duration} ${copy.unitS}` : cooldown.averageInterval ? `${copy.interval} ≈ ${cooldown.averageInterval} ${copy.unitS}` : copy.singleUse}</small></span>
        <span className={styles.stamps}>{cooldown.uses.slice(0, 5).map((time) => <button type="button" key={time} onClick={() => onCursor(time)} aria-label={`${cooldown.name} ${stamp(time)}`}>{stamp(time)}</button>)}</span>
      </div></li>)}</ul>
    </section> : null}

    {procGroups.length ? <section className={styles.panel} aria-labelledby="proc-state-title">
      <h3 id="proc-state-title">{copy.procsBuffs}</h3>
      <ul className={styles.rows}>{procGroups.map((proc) => <li key={proc.name}><button type="button" onClick={() => onCursor(proc.firstTime)}><span><strong>{proc.name}</strong><small>{proc.count} {copy.windows(proc.count)} · {Math.round(proc.duration * 10) / 10} {copy.unitS}</small></span><time>{stamp(proc.firstTime)}</time></button></li>)}</ul>
    </section> : null}
  </div>;
}
