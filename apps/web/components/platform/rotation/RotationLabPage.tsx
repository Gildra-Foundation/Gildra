"use client";

import dynamic from "next/dynamic";
import { startTransition, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasNotice } from "@gildra/atlas-ui/AtlasNotice";
import { BarChart3, Dumbbell } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { rotationT as t } from "@/lib/platform/rotation/rotationDictionary";
import type { RotationAbility, RotationAplRule, RotationPreset, RotationScenario, RotationSimulationResult, SavedRotationCombo } from "@/lib/platform/rotation/types";
import { priorityToAplRules } from "@/lib/platform/rotation/apl";
import { localizeRotationResult, mergeRotationAbility, rotationComboName } from "@/lib/platform/rotation/locale";
import { loadWowSourceNames } from "@/lib/wow/loadWowSourceNames";
import type { WowNameTable } from "@/lib/wow/wowNameTable";
import { gameAbilityName } from "@/lib/platform/rotation/abilityNames";
import { hasAbilityArt } from "./AbilityIcon";
// Static, not dynamic(): the priority list and the settings are the first screen of the lab.
import { BuildOptimizer } from "./BuildOptimizer";
import { PriorityEditor } from "./PriorityEditor";
import { getTalentSpecTheme } from "@/lib/talentSpecThemes";
import { characterStorageScope, withCharacterContext } from "@/lib/platform/rotation/characterRequestContext";
import { recordCharacterRun } from "@/lib/wow/characterRunHistory";
import { RotationCursorProvider, RotationCursorValueContext, useRotationCursorUpdate } from "./rotationCursorContext";
import { rotationLabCopy } from "./rotationLabCopy";
import styles from "./rotationLab.module.css";
import { rotationLabPageCopy } from "./rotationLabPageCopy";

/** Mounts heavy widgets once they come within `rootMargin` of the viewport; the placeholder reserves the widget's usual height. */
function DeferredMount({ children, placeholder, className, rootMargin = "0px" }: { children: ReactNode; placeholder: ReactNode; className?: string; rootMargin?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const mount = () => startTransition(() => setMounted(true));
    if (!("IntersectionObserver" in window)) {
      mount();
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      mount();
    }, { rootMargin });
    observer.observe(container);
    return () => observer.disconnect();
  }, [rootMargin]);
  return <div ref={containerRef} className={className}>{mounted ? children : placeholder}</div>;
}

const placeholder = () => <div className={styles.placeholder} aria-busy="true" />;
const RotationTimeline = dynamic(() => import("./RotationTimeline"), { loading: placeholder });
const CombatActionBar = dynamic(() => import("./CombatActionBar").then((module) => module.CombatActionBar), { loading: placeholder });
const RotationTrainer = dynamic(() => import("./RotationTrainer").then((module) => module.RotationTrainer), { loading: placeholder });
const MetricCards = dynamic(() => import("./MetricCards").then((module) => module.MetricCards));
const CombatStateInspector = dynamic(() => import("./CombatStateInspector").then((module) => module.CombatStateInspector));

type LabMode = "simulation" | "training";
type SimulationConfig = { scenario: RotationScenario; fightLength: number; targets: number; rules: string[]; aplRules: RotationAplRule[]; talentLoadout?: string };

function configsMatch(a: SimulationConfig | null, b: SimulationConfig) {
  return Boolean(a && a.scenario === b.scenario && a.fightLength === b.fightLength && a.targets === b.targets && JSON.stringify(a.aplRules) === JSON.stringify(b.aplRules) && (a.talentLoadout ?? "") === (b.talentLoadout ?? ""));
}

function simulationErrorMessage(message: string, tr: (value: string) => string, lang: Lang) {
  const normalized = message.toLowerCase();
  if (normalized.includes("healer") || normalized.includes("hps") || normalized.includes("unsupported_combat_model")) {
    return rotationLabPageCopy[lang].healersRequireADedicated;
  }
  if (normalized.includes("temporarily_unavailable") || normalized.includes("unavailable") || normalized.includes("503")) {
    return tr("Simulation engine is temporarily unavailable.");
  }
  if (normalized.includes("busy")) return tr("SimulationCraft worker is busy");
  if (normalized.includes("rate") || normalized.includes("429")) return tr("Too many simulation requests. Try again in a minute.");
  return tr("Simulation failed. Try again.");
}

type RotationLabPageProps = {
  preset: RotationPreset;
  spellbookAbilities?: RotationAbility[];
  lang: Lang;
  characterSlug?: string;
  dataMode?: "fixture" | "battle-net";
  connectedTalentLoadout?: string;
  profileFingerprint?: string;
};

export function RotationLabPage(props: RotationLabPageProps) {
  return <RotationCursorProvider><RotationLabPageContent {...props} /></RotationCursorProvider>;
}

function RotationLabPageContent({ preset, spellbookAbilities = [], lang, characterSlug, dataMode = "battle-net", connectedTalentLoadout, profileFingerprint = "initial" }: RotationLabPageProps) {
  const tr = t(lang);
  const copy = rotationLabCopy[lang];
  const [labMode, setLabMode] = useState<LabMode>("simulation");
  const [scenario, setScenario] = useState<RotationScenario>("single-target");
  const [fightLength, setFightLength] = useState(120);
  const [targets, setTargets] = useState(1);
  const [rules, setRules] = useState(preset.defaultRules);
  const [aplRules, setAplRules] = useState<RotationAplRule[]>(() => preset.defaultAplRules ?? priorityToAplRules(preset.defaultRules, "maintained"));
  const [activeTalentLoadout, setActiveTalentLoadout] = useState("");
  const [result, setResult] = useState<RotationSimulationResult | null>(null);
  const [lastRunConfig, setLastRunConfig] = useState<SimulationConfig | null>(null);
  const [status, setStatus] = useState<"idle" | "running" | "error">("idle");
  const [error, setError] = useState("");
  const setCursor = useRotationCursorUpdate();
  const resetPresetSlug = useRef(preset.slug);
  const [selectedCombo, setSelectedCombo] = useState<SavedRotationCombo | null>(null);
  // Results arrive from the API; Russian pages fetch the source names for them on demand.
  const [sourceNames, setSourceNames] = useState<Pick<WowNameTable, "source">>();
  // Fetch labels alongside the first simulation. Optimizer results can arrive
  // independently, so they also trigger the lookup.
  const analysisActive = status === "running" || result !== null;
  useEffect(() => {
    if (lang !== "ru" || !analysisActive || sourceNames) return;
    let active = true;
    loadWowSourceNames().then((names) => { if (active) setSourceNames(names); }, () => undefined);
    return () => { active = false; };
  }, [lang, analysisActive, sourceNames]);
  const theme = getTalentSpecTheme(preset.slug);
  const requestId = useRef(0);
  const requestController = useRef<AbortController | null>(null);
  const displayAbilities = useMemo(() => {
    const catalog = new Map<string, RotationAbility>([...preset.abilities, ...spellbookAbilities].map((ability) => [ability.id, ability]));
    for (const ability of [...(selectedCombo?.abilities ?? []), ...(result?.abilities ?? [])]) {
      const existing = catalog.get(ability.id);
      // A specialization portrait is never an ability's icon: without real art the
      // icon stays empty and AbilityIcon shows its neutral placeholder.
      const incomingIcon = hasAbilityArt(ability.iconUrl) && ability.iconUrl !== preset.character.iconUrl ? ability.iconUrl : "";
      const merged = mergeRotationAbility(existing, ability);
      catalog.set(ability.id, { ...merged, name: gameAbilityName(merged.name), iconUrl: incomingIcon || existing?.iconUrl || "" });
    }
    return [...catalog.values()];
  }, [preset.abilities, preset.character.iconUrl, result?.abilities, selectedCombo?.abilities, spellbookAbilities]);
  const byId = useMemo(() => new Map(displayAbilities.map((ability) => [ability.id, ability])), [displayAbilities]);
  const displayResult = useMemo(() => result ? localizeRotationResult(result, displayAbilities, lang, preset.gameLabels, sourceNames) : null, [displayAbilities, lang, preset.gameLabels, result, sourceNames]);
  const selectedComboName = selectedCombo ? rotationComboName(selectedCombo, lang) : undefined;
  const currentConfig = useMemo<SimulationConfig>(() => ({ scenario, fightLength, targets, rules, aplRules, talentLoadout: activeTalentLoadout || undefined }), [activeTalentLoadout, aplRules, fightLength, rules, scenario, targets]);
  const isDirty = Boolean(result && !configsMatch(lastRunConfig, currentConfig));

  const run = useCallback(async (override?: SimulationConfig) => {
    const input = override ?? currentConfig;
    const id = ++requestId.current;
    requestController.current?.abort();
    const controller = new AbortController();
    requestController.current = controller;
    setStatus("running");
    setError("");
    try {
      let response: Response | null = null;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        response = await fetch("/api/platform/rotation/simulations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(withCharacterContext({ spec: preset.slug, scenario: input.scenario, fightLengthSeconds: input.fightLength, targets: input.targets, rules: input.rules, aplRules: input.aplRules, ...(input.talentLoadout ? { talentLoadout: input.talentLoadout } : {}) }, characterSlug, dataMode)),
          signal: controller.signal,
        });
        if (![429, 503].includes(response.status) || attempt === 2) break;
        const seconds = Math.min(2, Math.max(.25, Number(response.headers.get("retry-after") ?? .5)));
        await new Promise((resolve) => window.setTimeout(resolve, seconds * 1000));
      }
      if (!response?.ok) {
        const payload = await response?.json().catch(() => null) as { error?: string; message?: string } | null;
        throw new Error(payload?.error || payload?.message || "Simulation failed. Try again.");
      }
      const payload = await response.json() as RotationSimulationResult;
      if (requestId.current !== id) return;
      setResult(payload);
      setSelectedCombo(null);
      setLastRunConfig({ ...input, rules: [...input.rules], aplRules: structuredClone(input.aplRules) });
      setCursor(Math.min(payload.findings[0]?.time ?? 0, payload.fightLengthSeconds));
      setStatus("idle");
      if (characterSlug && dataMode === "battle-net") void recordCharacterRun(characterSlug, preset.slug, {
        kind: "rotation", gameBuild: preset.patch || "unknown", profileFingerprint,
        scenario: { id: payload.scenario, durationSeconds: payload.fightLengthSeconds, targets: payload.targets },
        engine: payload.engine, metrics: { dps: payload.dps, deltaPercent: payload.baselineDelta, confidence: payload.confidence, iterations: payload.iterations },
        label: `${rotationLabPageCopy[lang].rotation} · ${payload.scenario}`,
      }).catch(() => undefined);
    } catch (reason) {
      if (controller.signal.aborted || requestId.current !== id) return;
      setError(reason instanceof Error ? reason.message : "Simulation failed. Try again.");
      setStatus("error");
    } finally {
      if (requestId.current === id) requestController.current = null;
    }
  }, [characterSlug, currentConfig, dataMode, lang, preset.patch, preset.slug, profileFingerprint]);

  useEffect(() => () => requestController.current?.abort(), []);
  useEffect(() => {
    if (resetPresetSlug.current === preset.slug) return;
    resetPresetSlug.current = preset.slug;
    requestController.current?.abort();
    setRules([...preset.defaultRules]);
    setAplRules(structuredClone(preset.defaultAplRules ?? priorityToAplRules(preset.defaultRules, "maintained")));
    setActiveTalentLoadout("");
    setResult(null);
    setLastRunConfig(null);
    setSelectedCombo(null);
    setScenario("single-target");
    setFightLength(120);
    setTargets(1);
    setStatus("idle");
    setError("");
  }, [preset.slug]);
  useEffect(() => {
    if (connectedTalentLoadout) setActiveTalentLoadout(connectedTalentLoadout);
  }, [connectedTalentLoadout]);

  const reset = (priorityOnly = false) => {
    const baseline: SimulationConfig = {
      scenario: priorityOnly ? scenario : "single-target",
      fightLength: priorityOnly ? fightLength : 120,
      targets: priorityOnly ? targets : 1,
      rules: [...preset.defaultRules],
      aplRules: structuredClone(preset.defaultAplRules ?? priorityToAplRules(preset.defaultRules, "maintained")),
      talentLoadout: activeTalentLoadout || undefined,
    };
    setScenario(baseline.scenario);
    setFightLength(baseline.fightLength);
    setTargets(baseline.targets);
    setRules(baseline.rules);
    setAplRules(baseline.aplRules);
    void run(baseline);
  };
  const chooseScenario = (value: RotationScenario) => {
    setScenario(value);
    setTargets((current) => value === "aoe" ? Math.max(3, current) : 1);
  };

  const liveReference = result?.engine.startsWith("SimulationCraft") ? result : null;
  const staleResult = Boolean(result && (isDirty || status === "error"));
  const opener = useMemo(() => {
    const castIds = result?.recommendedSequence?.slice(0, 8) ?? result?.casts.filter((cast) => cast.lane === "global").slice(0, 8).map((cast) => cast.abilityId) ?? [];
    return (castIds.length ? castIds : rules.slice(0, 8)).map((id) => byId.get(id)).filter((ability): ability is RotationAbility => Boolean(ability));
  }, [byId, result, rules]);
  const selectFinding = (time: number) => {
    setCursor(time);
    window.setTimeout(() => document.getElementById("rotation-timeline")?.scrollIntoView({ behavior: "smooth", block: "start" }), 40);
  };
  /** Jump from a result or a saved combo (far below) to the trainer, keeping the mode switch in view. */
  const showTraining = () => {
    setLabMode("training");
    window.setTimeout(() => document.getElementById("rotation-lab-modes")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  };
  const useCombo = (combo: SavedRotationCombo) => {
    setSelectedCombo(combo);
    setRules([...combo.rules]);
    setAplRules(structuredClone(combo.aplRules ?? priorityToAplRules(combo.rules)));
    showTraining();
  };
  const acceptOptimized = (optimized: RotationSimulationResult, combo: SavedRotationCombo) => {
    const optimizedApl = structuredClone(combo.aplRules ?? priorityToAplRules(combo.rules));
    const optimizedConfig = { scenario: combo.scenario, fightLength: optimized.fightLengthSeconds, targets: optimized.targets, rules: [...combo.rules], aplRules: optimizedApl, talentLoadout: activeTalentLoadout || undefined };
    setRules([...combo.rules]);
    setAplRules(optimizedApl);
    setResult(optimized);
    setLastRunConfig(optimizedConfig);
    setSelectedCombo(combo);
    setCursor(Math.min(optimized.findings[0]?.time ?? 0, optimized.fightLengthSeconds));
    if (characterSlug && dataMode === "battle-net") void recordCharacterRun(characterSlug, preset.slug, {
      kind: "rotation", gameBuild: preset.patch || "unknown", profileFingerprint,
      scenario: { id: optimized.scenario, durationSeconds: optimized.fightLengthSeconds, targets: optimized.targets },
      engine: optimized.engine, metrics: { dps: optimized.dps, deltaPercent: optimized.baselineDelta, confidence: optimized.confidence, iterations: optimized.iterations },
      label: `${rotationLabPageCopy[lang].optimizedRotation} · ${optimized.scenario}`,
    }).catch(() => undefined);
  };
  const changePriority = (nextRules: string[]) => {
    const existing = new Map(aplRules.map((rule) => [rule.abilityId, rule]));
    setRules(nextRules);
    setAplRules(nextRules.map((abilityId, index) => existing.get(abilityId) ?? { id: `custom-${index}-${abilityId}`, abilityId, conditions: [], source: "custom" }));
  };
  const changeApl = (next: RotationAplRule[]) => {
    setAplRules(next);
    setRules(next.map((rule) => rule.abilityId));
  };
  const specLabel = lang === "ru" ? theme?.specNameRu ?? preset.specialization : theme?.specName ?? preset.specialization;
  return (
    <div id="rotation-lab-content" data-spec={preset.slug} className={styles.lab}>
      <div id="rotation-lab-modes" className={styles.modes} role="group" aria-label={copy.modeLabel}>
        <button type="button" aria-pressed={labMode === "simulation"} aria-controls={labMode === "simulation" ? "lab-simulation-panel" : undefined} onClick={() => setLabMode("simulation")}><BarChart3 aria-hidden="true" />{copy.modeSimulation}</button>
        <button type="button" aria-pressed={labMode === "training"} aria-controls={labMode === "training" ? "lab-training-panel" : undefined} onClick={() => setLabMode("training")}><Dumbbell aria-hidden="true" />{copy.modeTraining}</button>
      </div>

      {labMode === "training" ? (
        <div id="lab-training-panel">
          <RotationTrainer
            abilities={displayAbilities}
            rules={rules}
            slug={preset.slug}
            lang={lang}
            storageScope={characterStorageScope(characterSlug, dataMode)}
            characterSlug={characterSlug}
            dataMode={dataMode}
            referenceDps={(selectedCombo?.dps ?? 0) > 0 ? selectedCombo?.dps : liveReference?.dps}
            referenceApm={liveReference?.castsPerMinute}
            referenceSequence={liveReference?.recommendedSequence ?? liveReference?.casts.filter((cast) => cast.lane === "global").map((cast) => cast.abilityId)}
            referenceSequenceSource="simulation-trace"
            comboSequence={selectedCombo?.sequence}
            comboSequenceSource={selectedCombo?.sequenceSource ?? (selectedCombo?.engine === "imported-tag" ? "imported-tag" : "saved-combo")}
            comboName={selectedComboName}
          />
        </div>
      ) : (
        <div id="lab-simulation-panel" className={styles.simulation}>
          <PriorityEditor abilities={displayAbilities} rules={rules} aplRules={aplRules} aplOptions={preset.aplOptions ?? { resources: [], buffs: [], cooldowns: preset.defaultRules }} lang={lang} onChange={changePriority} onAplChange={changeApl} onReset={() => reset(true)} interactionsDisabled={status === "running"} />
          <BuildOptimizer slug={preset.slug} specialization={specLabel} lang={lang} abilities={displayAbilities} scenario={scenario} fightLength={fightLength} targets={targets} rules={rules} aplRules={aplRules} characterSlug={characterSlug} dataMode={dataMode} connectedTalentLoadout={connectedTalentLoadout} currentResult={result} resultMatchesCurrent={!isDirty} sectionTitle={copy.buildTitle} onScenarioChange={chooseScenario} onFightLengthChange={setFightLength} onTargetsChange={setTargets} onTalentLoadoutChange={setActiveTalentLoadout} onOptimized={acceptOptimized} onUseCombo={useCombo} onSimulate={() => void run()} onReset={() => reset()} simulateLabel={status === "running" ? tr("Simulating") : tr("Start simulation")} simulating={status === "running"}>
            {error || isDirty || status === "running" ? <div className={styles.wide} role="status">
              {error ? <AtlasNotice tone="caution" title={tr("Simulation unavailable")} action={<AtlasButton size="sm" onClick={() => void run()}>{tr("Try again")}</AtlasButton>}>{simulationErrorMessage(error, tr, lang)}</AtlasNotice>
                : status === "running" ? <AtlasNotice title={tr("SimulationCraft is calculating your result")} />
                  : <AtlasNotice title={tr("Changes not simulated")} action={<AtlasButton size="sm" onClick={() => void run()}>{tr("Simulate changes")}</AtlasButton>} />}
            </div> : null}

            {displayResult ? <div className={styles.wide}>
              <MetricCards result={displayResult} opener={opener} lang={lang} stale={staleResult} onFinding={selectFinding} onTraining={showTraining} />
              <RotationCursorValueContext.Consumer>{(cursor) => <>
                <RotationTimeline result={displayResult} abilities={displayAbilities} lang={lang} cursor={cursor} onCursor={setCursor} />
                <CombatStateInspector result={displayResult} lang={lang} cursor={cursor} onCursor={setCursor} onFinding={selectFinding} />
              </>}</RotationCursorValueContext.Consumer>
            </div> : null}

            <DeferredMount className={styles.wide} rootMargin="600px 0px" placeholder={placeholder()}>
              <CombatActionBar abilities={displayAbilities} rules={rules} result={displayResult} fightLength={fightLength} lang={lang} stale={staleResult} slug={preset.slug} storageScope={characterStorageScope(characterSlug, dataMode)} characterSlug={characterSlug} dataMode={dataMode} onCursor={setCursor} />
            </DeferredMount>
          </BuildOptimizer>
        </div>
      )}
    </div>
  );
}
