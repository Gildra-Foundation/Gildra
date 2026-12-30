"use client";

import { useEffect, useMemo, useState } from "react";
import { Pause, Play, RotateCcw, Settings2, Square } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { rotationT as t } from "@/lib/platform/rotation/rotationDictionary";
import type { RotationAbility, RotationSequenceSource } from "@/lib/platform/rotation/types";
import { AbilityIcon } from "./AbilityIcon";
import { compactDps } from "./compactDps";
import { TrainerBarConfig } from "./TrainerBarConfig";
import { useRotationTrainer } from "./useRotationTrainer";
import { actionBindingLabel } from "./actionBarBindings";
import lab from "./rotationLab.module.css";
import styles from "./rotationTrainer.module.css";
import { rotationTrainerCopy } from "./rotationTrainerCopy";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import { formatClock } from "@gildra/atlas-ui/format";

const clock = (ms: number) => formatClock(Math.ceil(ms / 1000));
const dpsText = (value: number | null) => value === null ? "—" : value >= 1_000 ? compactDps(value) : String(value);

type TrainerInputs = {
  abilities: RotationAbility[];
  rules: string[];
  slug: string;
  lang: Lang;
  storageScope: string;
  characterSlug?: string;
  dataMode: "fixture" | "battle-net";
  referenceDps?: number | null;
  referenceApm?: number | null;
  referenceSequence?: string[];
  referenceSequenceSource?: RotationSequenceSource;
  comboSequence?: string[];
  comboSequenceSource?: RotationSequenceSource;
  comboName?: string;
};

export function RotationTrainer({ visible, onActive, ...inputs }: TrainerInputs & {
  visible: boolean;
  onActive: (active: boolean) => void;
}) {
  // A simulation can change while this drill is paused. Resume its original sequence
  // until the player explicitly switches to the new one or ends the drill.
  const [session, setSession] = useState<TrainerInputs | null>(null);
  const { abilities, rules, slug, lang, storageScope, characterSlug, dataMode, referenceDps, referenceApm, referenceSequence, referenceSequenceSource, comboSequence, comboSequenceSource, comboName } = session ?? inputs;
  const changed = session && (rules !== inputs.rules || comboSequence !== inputs.comboSequence
    || referenceDps !== inputs.referenceDps || referenceSequence?.join() !== inputs.referenceSequence?.join());
  const tr = t(lang);
  const trainer = useRotationTrainer({ abilities, rules, slug, storageScope, characterSlug, dataMode, referenceDps, referenceApm, referenceSequence, referenceSequenceSource, comboSequence, comboSequenceSource });
  const [configOpen, setConfigOpen] = useState(false);
  const [resetNotice, setResetNotice] = useState("");
  const active = ["countdown", "running", "paused"].includes(trainer.state.phase);
  const complete = trainer.state.phase === "complete";
  const byId = useMemo(() => new Map(abilities.map((ability) => [ability.id, ability])), [abilities]);
  const expected = trainer.expectedId ? byId.get(trainer.expectedId) : null;
  const queue = complete ? [] : Array.from({ length: Math.min(7, Math.max(0, trainer.sequence.length - 1)) }, (_, index) => trainer.sequence[(trainer.state.step + index + 1) % trainer.sequence.length]);
  const missingNames = trainer.missingAbilityIds.map((id) => byId.get(id)?.name ?? id).join(", ");
  const feedback = trainer.state.lastPressCorrect === null ? tr("Press the highlighted skill") : trainer.state.lastPressCorrect ? tr("Perfect — keep the rhythm") : tr("Wrong skill — the target stays active");
  const totalInputs = trainer.state.correct + trainer.state.mistakes;
  const sampleReady = trainer.state.correct >= 3 && trainer.state.elapsedMs >= 2_000;
  const displayedAccuracy = totalInputs ? `${trainer.accuracy}%` : "—";
  const recommendation = !sampleReady ? tr("Complete at least three correct casts to unlock a reliable estimate.") : trainer.accuracy < 85 ? tr("Slow down and prioritize clean inputs before increasing your pace.") : trainer.apm < Math.round((referenceApm ?? 60) * .72) ? tr("Your accuracy is solid. Increase the pace while keeping the sequence clean.") : tr("Excellent rhythm. Repeat the drill until the opener feels automatic.");
  const copy = rotationTrainerCopy[lang];
  const storageLabel = dataMode === "battle-net" && characterSlug
    ? copy.theBarSyncsTo
    : storageScope === "reference"
    ? copy.theBarIsSaved
    : copy.theBarIsSaved2;

  useEffect(() => {
    if (!resetNotice) return;
    const timer = window.setTimeout(() => setResetNotice(""), 3200);
    return () => window.clearTimeout(timer);
  }, [resetNotice]);

  const pause = trainer.pause;
  useEffect(() => {
    if (!visible) pause();
  }, [visible, pause]);
  useEffect(() => {
    if (complete) { setSession(null); onActive(false); }
  }, [complete, onActive]);

  const start = () => {
    if (!trainer.canStart) return setConfigOpen(true);
    setConfigOpen(false);
    setResetNotice("");
    setSession(inputs);
    onActive(true);
    trainer.start();
  };
  const resetDrill = () => {
    setSession(null);
    onActive(false);
    trainer.resetSession();
    setResetNotice(copy.drillResetTimerDps);
  };

  const running = trainer.state.phase === "running";
  const stats: Array<[string, string | number]> = [
    [tr("Training estimate"), sampleReady ? dpsText(trainer.trainingDps) : "—"],
    ["SimC DPS", referenceDps && referenceDps > 0 ? dpsText(referenceDps) : "—"],
    [complete ? tr("Active time") : tr("Time"), clock(complete ? trainer.state.elapsedMs : trainer.state.remainingMs)],
    [tr("Accuracy"), displayedAccuracy],
    [tr("Best streak"), trainer.state.bestStreak],
    [tr("Effective APM"), trainer.apm],
    [tr("Avg. reaction"), trainer.averageReaction ? `${trainer.averageReaction} ${copy.unitMs}` : "—"],
    complete ? [tr("Correct casts"), trainer.state.correct] : [tr("Combos"), trainer.state.rounds],
  ];

  return (
    <section ref={trainer.inputRef} tabIndex={-1} id="rotation-trainer" className={`${lab.panel} ${styles.trainer}`} data-spec={slug} aria-labelledby="rotation-trainer-title">
      <header className={lab.panelHeader}>
        <h2 id="rotation-trainer-title">{comboName ?? tr("Rotation training ground")}</h2>
        <div className={lab.buttonRow}>
          <label><span>{tr("Drill")}</span><AtlasSelect value={trainer.drill} disabled={active || !trainer.hydrated} onChange={(event) => trainer.setDrill(event.target.value as "combo" | "burst" | "priority")}>{comboSequence?.length ? <option value="combo">{comboName ?? copy.savedCombo}</option> : null}<option value="burst">{tr("Burst opener")}</option><option value="priority">{tr("Priority recall")}</option></AtlasSelect></label>
          <label><span>{tr("Duration")}</span><AtlasSelect value={trainer.duration} disabled={active || !trainer.hydrated} onChange={(event) => trainer.setDuration(Number(event.target.value))}>{[30, 60, 120].map((value) => <option key={value} value={value}>{value} {copy.unitS}</option>)}</AtlasSelect></label>
          <button type="button" disabled={active || !trainer.hydrated} aria-haspopup="dialog" aria-expanded={configOpen} onClick={() => setConfigOpen(true)}><Settings2 aria-hidden="true" />{tr("Configure bar")}</button>
          {running ? <button type="button" onClick={trainer.pause}><Pause aria-hidden="true" />{tr("Pause")}</button> : null}
          {trainer.state.phase === "paused" ? <button type="button" data-primary="" onClick={trainer.resume}><Play aria-hidden="true" />{tr("Resume")}</button> : null}
          {active ? <>
            <button type="button" onClick={resetDrill}><RotateCcw aria-hidden="true" />{copy.resetDrill}</button>
            <button type="button" onClick={trainer.stop}><Square aria-hidden="true" />{tr("Finish")}</button>
          </> : <button type="button" data-primary="" disabled={!trainer.hydrated} onClick={start} aria-describedby={!trainer.canStart ? "trainer-config-error" : undefined}><Play aria-hidden="true" />{complete ? tr("Train again") : tr("Start training")}</button>}
        </div>
      </header>

      {changed ? <div className={lab.buttonRow}>
        <span role="status">{copy.previousSetup}</span>
        <button type="button" onClick={resetDrill}>{copy.applyChanges}</button>
      </div> : null}
      {resetNotice ? <p className={lab.muted} role="status">{resetNotice}</p> : null}
      {!trainer.hydrated ? <p id="trainer-config-error" className={lab.muted} role="status">{copy.loadingYourActionBar}</p> : null}
      {trainer.hydrated && !trainer.canStart && !active ? <div id="trainer-config-error" className={styles.validation} role="alert"><span><strong>{tr("Action bar needs attention")}</strong> {missingNames ? `${tr("Bind the required skills")}: ${missingNames}.` : tr("Every required skill needs a unique key.")}</span><button type="button" onClick={() => { trainer.resetLayout(); setConfigOpen(true); }}><RotateCcw aria-hidden="true" />{tr("Restore required skills")}</button></div> : null}

      <TrainerBarConfig open={configOpen} lang={lang} abilities={abilities} slots={trainer.slots} storageLabel={storageLabel} onClose={() => setConfigOpen(false)} onUpdateSlot={trainer.updateSlot} onMoveSlot={trainer.moveSlot} onRemoveSlot={trainer.removeSlot} onAddSlot={trainer.addSlot} onReset={trainer.resetLayout} />

      {complete ? (
        <section className={styles.sessionSummary} aria-labelledby="session-summary-title">
          <h3 id="session-summary-title">{sampleReady ? tr("Drill complete") : tr("Short practice saved")}</h3>
          <p>{recommendation}</p>
        </section>
      ) : (
        <div className={styles.stage} data-phase={trainer.state.phase}>
          <div className={styles.target} aria-live="polite">
            <span>{trainer.state.phase === "paused" ? tr("SESSION PAUSED") : trainer.state.phase === "countdown" ? tr("GET READY") : tr("PRESS NEXT")}</span>
            {trainer.state.phase === "countdown" ? <strong className={styles.countdown}>{trainer.state.countdown}</strong> : expected ? <div key={`${expected.id}-${trainer.state.correct}`}><AbilityIcon ability={expected} size="lg" /><strong>{expected.name}</strong><kbd>{actionBindingLabel(trainer.slots.find((slot) => slot.abilityId === expected.id)?.key ?? "")}</kbd></div> : null}
            {active ? <small data-miss={trainer.state.lastPressCorrect === false || undefined}>{trainer.state.phase === "paused" ? tr("Resume when you are ready") : feedback}</small> : null}
          </div>
          {queue.length ? <div className={styles.queue}>
            <span>{tr("Coming next")}</span>
            <ol aria-label={tr("Upcoming combo")}>{queue.map((abilityId, index) => { const ability = byId.get(abilityId); return ability ? <li key={`${abilityId}-${index}`}><AbilityIcon ability={ability} size="sm" /><span>{ability.name}</span></li> : null; })}</ol>
          </div> : null}
        </div>
      )}

      <div className={styles.bar} role="group" aria-label={tr("Training action bar")}>
        {trainer.slots.map((slot) => {
          const ability = byId.get(slot.abilityId);
          if (!ability) return null;
          const isTarget = running && trainer.expectedId === ability.id;
          const pressed = trainer.state.lastPressedId === ability.id ? trainer.state.lastPressCorrect : null;
          return (
            <button key={ability.id} type="button" data-ability={ability.id} data-trainer-cast data-pressed={pressed === null ? undefined : pressed ? "hit" : "miss"} disabled={!running} onClick={() => trainer.press(ability.id)}
              className={isTarget ? `${styles.trainerSkill} ${styles.trainerSkillTarget}` : styles.trainerSkill} aria-label={`${tr("Cast")}: ${ability.name} (${slot.key})`}>
              <AbilityIcon ability={ability} size="lg" />
              <kbd title={slot.key}>{actionBindingLabel(slot.key)}</kbd>
              <span>{ability.name}</span>
            </button>
          );
        })}
      </div>

      <dl className={lab.metrics} aria-label={tr("Training session metrics")}>{stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </section>
  );
}
