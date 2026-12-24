import { AlertTriangle, LoaderCircle, RefreshCw } from "lucide-react";
import { talentText, type TalentLang } from "@/components/talents/talentLocale";
import styles from "@/components/wow/audit/characterTalentSimulator.module.css";
import tools from "@/components/wow/audit/characterTools.module.css";
import { formatNumber } from "@/lib/format";
import { UNVERIFIED_ICON } from "@/lib/talentIcons";
import type { TalentScenarioId } from "@/lib/wow/testCharacterTalentAudit";
import type { TalentChange } from "./talentBuildEdit";
import type { CombatStats, TalentSimulation } from "./useTalentSimulation";

type Props = { lang: TalentLang; simulation: TalentSimulation; baseStats: CombatStats; scenario: TalentScenarioId; onRetry: () => void };

/** What the edit does to the damage: the verdict, both fights and the changed stats. */
export function TalentSimulationResult({ lang, simulation, baseStats, scenario, onRetry }: Props) {
  if (simulation.status === "loading") return <p className={tools.status}><LoaderCircle className={tools.spin} aria-hidden="true" />{talentText(lang, "Считаем урон…")}</p>;
  if (simulation.status === "error") return <div className={styles.simError}><p className={tools.alert}><AlertTriangle aria-hidden="true" />{simulation.error}</p><button type="button" className={tools.quiet} onClick={onRetry}><RefreshCw aria-hidden="true" />{talentText(lang, "Повторить расчёт")}</button></div>;
  const { answer } = simulation;
  const singleTarget = answer.singleTargetDelta ?? 0;
  const aoe = answer.aoeDelta ?? 0;
  return <>
    <ResultVerdict lang={lang} singleTarget={singleTarget} aoe={aoe} singleTargetMargin={answer.uncertainty?.singleTargetPercent ?? 0} aoeMargin={answer.uncertainty?.aoePercent ?? 0} scenario={scenario} />
    <div className={styles.damage}>
      <Metric lang={lang} name={talentText(lang, "Одна цель")} before={answer.baselineSingleTargetDps} after={answer.candidateSingleTargetDps} change={singleTarget} marginPercent={answer.uncertainty?.singleTargetPercent} />
      <Metric lang={lang} name={`${talentText(lang, "Пачка")}${answer.encounter?.aoeTargets ? ` · ${answer.encounter.aoeTargets}` : ""}`} before={answer.baselineAoeDps} after={answer.candidateAoeDps} change={aoe} marginPercent={answer.uncertainty?.aoePercent} />
    </div>
    <StatChanges lang={lang} base={baseStats} deltas={answer.statDeltas} />
  </>;
}

export function TalentChangeSet({ lang, changes }: { lang: TalentLang; changes: TalentChange[] }) {
  const groups: Array<{ kind: TalentChange["kind"]; title: string }> = [
    { kind: "added", title: talentText(lang, "Добавлены") },
    { kind: "removed", title: talentText(lang, "Сняты") },
    { kind: "automatic", title: talentText(lang, "Отключены деревом") },
    { kind: "choice", title: talentText(lang, "Изменён вариант") },
  ];
  return <section className={styles.changeSet} aria-label={talentText(lang, "Изменения")}>
    {groups.map((group) => {
      const entries = changes.filter((change) => change.kind === group.kind);
      return entries.length ? <div key={group.kind} data-kind={group.kind}><h4>{group.title}</h4><ul>{entries.map((change) => <li key={change.id}><img src={change.iconUrl || UNVERIFIED_ICON} alt="" width={24} height={24} /><span>{change.name}</span><em>{change.kind === "added" ? "+" : change.kind === "choice" ? "↔" : "−"}{change.kind === "choice" ? "" : change.ranks}</em></li>)}</ul></div> : null;
    })}
  </section>;
}

function ResultVerdict({ lang, singleTarget, aoe, singleTargetMargin, aoeMargin, scenario }: { lang: TalentLang; singleTarget: number; aoe: number; singleTargetMargin: number; aoeMargin: number; scenario: TalentScenarioId }) {
  const group = scenario === "pve-aoe" || scenario === "mythic-plus";
  const primary = group ? aoe : singleTarget;
  const primaryMargin = group ? aoeMargin : singleTargetMargin;
  const direction = (value: number, margin: number) => value > margin ? 1 : value < -margin ? -1 : 0;
  const singleDirection = direction(singleTarget, singleTargetMargin);
  const aoeDirection = direction(aoe, aoeMargin);
  const [tone, text] = singleDirection > 0 && aoeDirection < 0 ? ["mixed", talentText(lang, "Сильнее в одну цель, слабее по пачке")]
    : aoeDirection > 0 && singleDirection < 0 ? ["mixed", talentText(lang, "Сильнее по пачке, слабее в босса")]
    : Math.abs(primary) <= primaryMargin ? ["even", talentText(lang, "Разница меньше погрешности")]
    : primary > primaryMargin ? ["good", talentText(lang, "Для выбранного режима стало лучше")]
    : ["bad", talentText(lang, "Для выбранного режима стало хуже")];
  return <p className={styles.verdict} data-tone={tone}>{text}</p>;
}

const delta = (percent: number) => Math.abs(percent) < .005 ? "0" : `${percent > 0 ? "+" : ""}${percent.toFixed(2)}%`;
const dps = (value: number | undefined, lang: TalentLang) => Number.isFinite(value) ? formatNumber(value!, lang) : "—";

function Metric({ lang, name, before, after, change, marginPercent = 0 }: { lang: TalentLang; name: string; before?: number; after?: number; change: number; marginPercent?: number }) {
  const conclusive = Math.abs(change) > marginPercent;
  const tone = conclusive && change > .005 ? "good" : conclusive && change < -.005 ? "bad" : "even";
  return <div data-tone={tone}><span>{name}</span><b>{delta(change)}</b><small>{dps(before, lang)} → {dps(after, lang)} DPS</small></div>;
}

function StatChanges({ lang, base, deltas }: { lang: TalentLang; base: CombatStats; deltas?: CombatStats }) {
  if (!deltas) return null;
  const rows = ([["crit", "Критический удар"], ["haste", "Скорость"], ["mastery", "Искусность"], ["versatility", "Универсальность"]] as const)
    .filter(([key]) => Math.abs(deltas[key]) >= .005);
  if (!rows.length) return null;
  return <dl className={styles.stats}>{rows.map(([key, name]) => <div key={key}><dt>{talentText(lang, name)}</dt><dd>{base[key].toFixed(2)}% <em>{deltas[key] > 0 ? "+" : ""}{deltas[key].toFixed(2)}</em></dd></div>)}</dl>;
}
