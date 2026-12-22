import { Crosshair, Dumbbell } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { rotationT as t } from "@/lib/platform/rotation/rotationDictionary";
import type { RotationAbility, RotationSimulationResult } from "@/lib/platform/rotation/types";
import { AbilityIcon } from "./AbilityIcon";
import { rotationLabPageCopy } from "./rotationLabPageCopy";
import styles from "./rotationLab.module.css";

const compactDps = (value: number) => value >= 1_000_000 ? `${(value / 1_000_000).toFixed(2)}M` : `${Math.round(value / 1000)}K`;

/** The result of a run: DPS first, then the engine's metrics, the opening sequence and what to do next. */
export function MetricCards({ result, opener, lang, stale = false, onFinding, onTraining }: {
  result: RotationSimulationResult;
  opener: RotationAbility[];
  lang: Lang;
  stale?: boolean;
  onFinding: (time: number) => void;
  onTraining: () => void;
}) {
  const tr = t(lang);
  const copy = rotationLabPageCopy[lang];
  const title = { "single-target": tr("Single-target simulation"), aoe: tr("AoE Simulation"), execute: tr("Execute simulation") }[result.scenario];
  // Whose gear the number belongs to decides how to read it, so it is the number's label.
  const dpsLabel = !result.engine.startsWith("SimulationCraft") ? copy.dpsEstimate : result.accuracy?.mode === "simulationcraft-armory" ? copy.dpsPersonal : copy.dpsReference;
  const firstFinding = result.findings[0];
  return (
    <section id="rotation-result" className={`${styles.panel} ${styles.result}`} data-stale={stale || undefined} aria-labelledby="rotation-result-title">
      <header className={styles.panelHeader}>
        <h2 id="rotation-result-title">{title}</h2>
        {stale ? <span className={styles.stale}>{tr("Previous successful result")}</span> : null}
        <div className={styles.buttonRow}>
          {firstFinding ? <button type="button" onClick={() => onFinding(firstFinding.time)}><Crosshair aria-hidden="true" />{copy.showMainFinding}</button> : null}
          <button type="button" onClick={onTraining}><Dumbbell aria-hidden="true" />{copy.goToTraining}</button>
        </div>
      </header>
      <dl className={styles.metrics}>
        <div data-lead=""><dt>{dpsLabel}</dt><dd>{compactDps(result.dps)}{result.baselineIncluded !== false && result.baselineDelta ? <small data-tone={result.baselineDelta > 0 ? "up" : "down"}>{result.baselineDelta > 0 ? "+" : ""}{result.baselineDelta}%</small> : null}</dd></div>
        {result.metrics.map((metric) => <div key={metric.label}><dt>{tr(metric.label)}</dt><dd>{metric.value}</dd></div>)}
        <div><dt>{tr("Fight length")}</dt><dd>{result.fightLengthSeconds} {copy.unitS}</dd></div>
        <div><dt>{tr("Targets")}</dt><dd>{result.targets}</dd></div>
      </dl>
      {opener.length ? <>
        <h3>{tr("Opening sequence")}</h3>
        <ol className={styles.sequence}>{opener.map((ability, index) => <li key={`${ability.id}-${index}`}><b>{index + 1}</b><AbilityIcon ability={ability} size="sm" /><span>{ability.name}</span></li>)}</ol>
      </> : null}
    </section>
  );
}
