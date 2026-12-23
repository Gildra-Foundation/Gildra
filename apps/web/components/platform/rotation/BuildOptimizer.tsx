"use client";

import { useEffect, useMemo, useState, type ReactNode, type SetStateAction } from "react";
import { ArrowDown, ArrowUp, ClipboardPaste, Dumbbell, Edit3, Play, Plus, RotateCcw, Save, Search, Share2, Trash2, X } from "lucide-react";
import { TalentsIcon } from "@gildra/atlas-ui/icons/sections";
import type { Lang } from "@/lib/i18n";
import type { RotationAbility, RotationAplRule, RotationBuildProfile, RotationScenario, RotationSimulationResult, SavedRotationCombo } from "@/lib/platform/rotation/types";
import { AbilityIcon } from "./AbilityIcon";
import styles from "./rotationLab.module.css";
import Link from "next/link";
import { AtlasNotice } from "@gildra/atlas-ui/AtlasNotice";
import { FURY_REFERENCE_LOADOUT, TALENT_HANDOFF_STORAGE_KEY } from "@/lib/wowTalentLoadout";
import { characterStorageScope, withCharacterContext } from "@/lib/platform/rotation/characterRequestContext";
import { validateAplRules } from "@/lib/platform/rotation/apl";
import type { AplSearchSpace } from "@/lib/platform/rotation/aplOptimizer";
import { useCharacterWorkspaceDocument } from "@/lib/wow/useCharacterWorkspaceDocument";
import { mergeRotationAbility, rotationComboName, rotationScenarioLabel } from "@/lib/platform/rotation/locale";
import { buildOptimizerCopy } from "./buildOptimizerCopy";
import { copyText } from "@gildra/atlas-ui/clipboard";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";

type StoredStudio = { builds: RotationBuildProfile[]; combos: SavedRotationCombo[]; selectedBuildId?: string };
type OptimizerScore = { candidateId: string; label: string; reason: string; mutation: "baseline" | "priority" | "threshold" | "state"; dps: number; rules: string[]; aplRules: RotationAplRule[]; result: RotationSimulationResult; verified?: boolean; verificationDelta?: number; meaningfulGain?: number };
type SharedRotationTag = { v: 1; spec: string; name: string; scenario: RotationScenario; targetCount?: number; rules: string[]; aplRules?: RotationAplRule[]; sequence: string[] };

const now = () => Date.now();
const id = () => typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const referenceBuild = (slug: string, specialization: string, ru: boolean): RotationBuildProfile => ({
  id: `reference-${slug}`,
  name: ru ? `${specialization} · базовый профиль` : `${specialization} · baseline`,
  talentLoadout: slug === "fury-warrior" ? FURY_REFERENCE_LOADOUT : "",
  source: "reference",
  createdAt: now(),
  updatedAt: now(),
});
const validLoadout = (value: string) => value.length >= 20 && value.length <= 512 && /^[A-Za-z0-9+/=_-]+$/.test(value);
const compactDps = (value: number) => value >= 1_000_000 ? `${(value / 1_000_000).toFixed(2)}M` : `${Math.round(value / 1_000)}K`;

function encodeShareTag(payload: SharedRotationTag) {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `GLD1.${btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
}

function decodeShareTag(value: string): SharedRotationTag | null {
  try {
    const encoded = value.trim().replace(/^GLD1\./i, "").replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(encoded.padEnd(Math.ceil(encoded.length / 4) * 4, "="));
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes)) as SharedRotationTag;
    return payload?.v === 1 ? payload : null;
  } catch { return null; }
}

async function simulateCandidate(input: Record<string, unknown>, lang: Lang) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const response = await fetch("/api/platform/rotation/simulations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (response.ok) return response.json() as Promise<RotationSimulationResult>;
    if (![429, 503].includes(response.status) || attempt === 3) {
      const payload = await response.json().catch(() => null) as { error?: string; message?: string } | null;
      const error = `${payload?.error ?? ""} ${payload?.message ?? ""}`.toLowerCase();
      if (response.status === 429 || error.includes("busy")) throw new Error(buildOptimizerCopy[lang].simulationcraftIsBusyTry);
      if (error.includes("healer") || error.includes("unsupported_combat_model")) throw new Error(buildOptimizerCopy[lang].thisSpecializationRequiresA);
      throw new Error(buildOptimizerCopy[lang].couldNotGetA);
    }
    const wait = Math.min(2200, Math.max(350, Number(response.headers.get("retry-after") ?? 1) * 1000));
    await new Promise((resolve) => window.setTimeout(resolve, wait));
  }
  throw new Error(buildOptimizerCopy[lang].simulationcraftDidNotRespond);
}

function validStudio(value: unknown): StoredStudio {
  const parsed = value && typeof value === "object" ? value as Partial<StoredStudio> : {};
  const builds = Array.isArray(parsed.builds) ? parsed.builds.filter((build): build is RotationBuildProfile => Boolean(build && build.source === "custom" && typeof build.id === "string" && typeof build.name === "string" && typeof build.talentLoadout === "string" && validLoadout(build.talentLoadout))) : [];
  const combos = Array.isArray(parsed.combos) ? parsed.combos.filter((combo): combo is SavedRotationCombo => Boolean(combo && typeof combo.id === "string" && Array.isArray(combo.sequence) && combo.sequence.length)) : [];
  return { builds, combos, selectedBuildId: typeof parsed.selectedBuildId === "string" ? parsed.selectedBuildId : undefined };
}

export function BuildOptimizer({ slug, specialization, lang, abilities, scenario, fightLength, targets, rules, aplRules, characterSlug, dataMode, connectedTalentLoadout, currentResult, resultMatchesCurrent, sectionTitle, onScenarioChange, onFightLengthChange, onTargetsChange, onTalentLoadoutChange, onOptimized, onUseCombo, onSimulate, onReset, simulateLabel, simulating = false, children }: {
  slug: string;
  specialization: string;
  lang: Lang;
  abilities: RotationAbility[];
  scenario: RotationScenario;
  fightLength: number;
  targets: number;
  rules: string[];
  aplRules: RotationAplRule[];
  characterSlug?: string;
  dataMode: "fixture" | "battle-net";
  connectedTalentLoadout?: string;
  currentResult: RotationSimulationResult | null;
  resultMatchesCurrent: boolean;
  sectionTitle: string;
  onScenarioChange: (scenario: RotationScenario) => void;
  onFightLengthChange: (seconds: number) => void;
  onTargetsChange: (targets: number) => void;
  onTalentLoadoutChange: (loadout: string) => void;
  onOptimized: (result: RotationSimulationResult, combo: SavedRotationCombo) => void;
  onUseCombo: (combo: SavedRotationCombo) => void;
  /** The one main action of the form: simulate the current build, encounter and priority. */
  onSimulate: () => void;
  onReset: () => void;
  simulateLabel: string;
  simulating?: boolean;
  /** The result and the action bar: they sit between the fresh combo and the saved ones. */
  children?: ReactNode;
}) {
  const ru = lang === "ru";
  const copy = buildOptimizerCopy[lang];
  const baselineBuild = useMemo(() => {
    const fallback = referenceBuild(slug, specialization, ru);
    return characterSlug
      ? { ...fallback, name: dataMode === "battle-net" ? (ru ? `${specialization} · текущий билд Battle.net` : `${specialization} · current Battle.net build`) : (ru ? `${specialization} · тестовый профиль` : `${specialization} · demo profile`), talentLoadout: connectedTalentLoadout ?? (dataMode === "battle-net" ? "" : fallback.talentLoadout) }
      : fallback;
  }, [characterSlug, connectedTalentLoadout, dataMode, ru, slug, specialization]);
  const referenceBuildId = baselineBuild.id;
  const storageKey = `gildra:rotation-build-studio:${slug}:${characterStorageScope(characterSlug, dataMode)}:v2`;
  const initialStudio = useMemo<StoredStudio>(() => ({ builds: [], combos: [], selectedBuildId: referenceBuildId }), [referenceBuildId]);
  const workspace = useCharacterWorkspaceDocument({
    lang,
    enabled: dataMode === "battle-net" && Boolean(characterSlug), characterSlug: characterSlug ?? "reference--reference--reference", specializationSlug: slug,
    kind: "rotation-studio", localStorageKey: storageKey, initialValue: initialStudio, validate: validStudio,
  });
  const builds = useMemo(() => [baselineBuild, ...workspace.value.builds.filter((build) => build.id !== referenceBuildId)], [baselineBuild, referenceBuildId, workspace.value.builds]);
  const combos = workspace.value.combos;
  const selectedBuildId = builds.some((build) => build.id === workspace.value.selectedBuildId) ? workspace.value.selectedBuildId! : referenceBuildId;
  const hydrated = workspace.hydrated;
  const setBuilds = (action: SetStateAction<RotationBuildProfile[]>) => workspace.setValue((current) => {
    const full = [baselineBuild, ...current.builds.filter((build) => build.id !== referenceBuildId)];
    const next = typeof action === "function" ? action(full) : action;
    return { ...current, builds: next.filter((build) => build.source === "custom") };
  });
  const setCombos = (action: SetStateAction<SavedRotationCombo[]>) => workspace.setValue((current) => ({ ...current, combos: typeof action === "function" ? action(current.combos) : action }));
  const setSelectedBuildId = (action: SetStateAction<string>) => workspace.setValue((current) => ({ ...current, selectedBuildId: typeof action === "function" ? action(current.selectedBuildId ?? referenceBuildId) : action }));
  const [buildEditor, setBuildEditor] = useState<"new" | "edit" | null>(null);
  const [buildName, setBuildName] = useState("");
  const [talentLoadout, setTalentLoadout] = useState("");
  const [editingComboId, setEditingComboId] = useState<string | null>(null);
  const [comboName, setComboName] = useState("");
  const [comboSequence, setComboSequence] = useState<string[]>([]);
  const [addAbility, setAddAbility] = useState(abilities[0]?.id ?? "");
  const [optimizing, setOptimizing] = useState(false);
  const [optimizerStep, setOptimizerStep] = useState(0);
  const [optimizerTotal, setOptimizerTotal] = useState(0);
  const [scores, setScores] = useState<OptimizerScore[]>([]);
  const [searchSpace, setSearchSpace] = useState<AplSearchSpace | null>(null);
  const [readyComboId, setReadyComboId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [shareTag, setShareTag] = useState("");
	const byId = useMemo(() => {
	  const catalog = new Map(abilities.map((ability) => [ability.id, ability]));
	  for (const combo of combos) for (const ability of combo.abilities ?? []) {
	    const existing = catalog.get(ability.id);
	    const incomingIcon = ability.iconUrl && !ability.iconUrl.includes("/assets/specs/") ? ability.iconUrl : "";
    catalog.set(ability.id, { ...mergeRotationAbility(existing, ability), iconUrl: incomingIcon || existing?.iconUrl || "" });
	  }
	  for (const score of scores) for (const ability of score.result.abilities ?? []) {
	    const existing = catalog.get(ability.id);
	    const incomingIcon = ability.iconUrl && !ability.iconUrl.includes("/assets/specs/") ? ability.iconUrl : "";
    catalog.set(ability.id, { ...mergeRotationAbility(existing, ability), iconUrl: incomingIcon || existing?.iconUrl || "" });
	  }
	  return catalog;
	}, [abilities, combos, scores]);
  const selectedBuild = builds.find((build) => build.id === selectedBuildId) ?? builds[0];
  const buildCombos = combos.filter((combo) => combo.buildId === selectedBuild?.id).sort((a, b) => b.updatedAt - a.updatedAt);
  const latestCombo = buildCombos.find((combo) => combo.id === readyComboId);
  const comboLabel = (combo: SavedRotationCombo) => rotationComboName(combo, lang, combo.buildId === referenceBuildId ? baselineBuild.name : combo.buildName);
  const trainingCombo = (combo: SavedRotationCombo) => ({ ...combo, name: comboLabel(combo), buildName: combo.buildId === referenceBuildId ? baselineBuild.name : combo.buildName });
  const talentCalculatorParams = new URLSearchParams({ returnTo: `${ru ? "/ru" : ""}/wow/rotation/${slug}` });
  if (selectedBuild?.talentLoadout) talentCalculatorParams.set("import", selectedBuild.talentLoadout);
  const talentCalculatorHref = `${ru ? "/ru" : ""}/talents/${slug}?${talentCalculatorParams}`;

  useEffect(() => {
    if (!hydrated) return;
    const params = new URLSearchParams(window.location.search);
    let handoff: { talentLoadout?: string; talentBuildName?: string } = {};
    try { handoff = JSON.parse(window.sessionStorage.getItem(TALENT_HANDOFF_STORAGE_KEY) ?? "{}") as { talentLoadout?: string; talentBuildName?: string }; } catch { handoff = {}; }
    const calculatorLoadout = (params.get("talentLoadout") ?? handoff?.talentLoadout ?? "").trim();
    const calculatorName = (params.get("talentBuildName") ?? handoff?.talentBuildName ?? "").trim().slice(0, 48) || (ru ? `Мой билд: ${specialization}` : `My ${specialization} build`);
    if (validLoadout(calculatorLoadout)) {
      const timestamp = now();
      const calculatorBuild: RotationBuildProfile = { id: `talent-calculator-${slug}`, name: calculatorName, talentLoadout: calculatorLoadout, source: "custom", createdAt: timestamp, updatedAt: timestamp };
      setBuilds((current) => [current[0], calculatorBuild, ...current.filter((build) => build.id !== calculatorBuild.id && build.source === "custom")]);
      setSelectedBuildId(calculatorBuild.id);
      params.delete("talentLoadout");
      params.delete("talentBuildName");
      try { window.sessionStorage.removeItem(TALENT_HANDOFF_STORAGE_KEY); } catch { /* no-op */ }
      window.history.replaceState({}, "", `${window.location.pathname}${params.size ? `?${params}` : ""}${window.location.hash}`);
      setNotice(copy.calculatorBuildConnectedNow);
    }
  }, [hydrated, ru, slug, specialization]);
  useEffect(() => {
    onTalentLoadoutChange(selectedBuild?.talentLoadout ?? "");
  }, [onTalentLoadoutChange, selectedBuild?.talentLoadout]);
  useEffect(() => {
    if (!connectedTalentLoadout) return;
    setBuilds((current) => [baselineBuild, ...current.filter((build) => build.id !== referenceBuildId)]);
    setSelectedBuildId(referenceBuildId);
    setScores([]);
    setReadyComboId(null);
  }, [baselineBuild, connectedTalentLoadout, referenceBuildId]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const openNewBuild = () => { setBuildName(ru ? `Мой билд: ${specialization}` : `My ${specialization} build`); setTalentLoadout(""); setBuildEditor("new"); setError(""); };
  const openBuildEdit = () => {
    if (!selectedBuild) return;
    setBuildName(selectedBuild.source === "reference" ? `${selectedBuild.name} · ${copy.copy}` : selectedBuild.name);
    setTalentLoadout(selectedBuild.talentLoadout);
    setBuildEditor(selectedBuild.source === "reference" ? "new" : "edit");
    setError("");
  };
  const saveBuild = () => {
    const name = buildName.trim();
    const loadout = talentLoadout.trim();
    if (name.length < 2) return setError(copy.giveTheBuildA);
    if (!validLoadout(loadout)) return setError(copy.pasteACompleteWow);
    const timestamp = now();
    if (buildEditor === "edit" && selectedBuild?.source === "custom") {
      setBuilds((current) => current.map((build) => build.id === selectedBuild.id ? { ...build, name, talentLoadout: loadout, updatedAt: timestamp } : build));
      setCombos((current) => current.map((combo) => combo.buildId === selectedBuild.id ? { ...combo, buildName: name } : combo));
    } else {
      const build: RotationBuildProfile = { id: id(), name, talentLoadout: loadout, source: "custom", createdAt: timestamp, updatedAt: timestamp };
      setBuilds((current) => [...current, build]);
      setSelectedBuildId(build.id);
    }
    setBuildEditor(null);
    setNotice(copy.buildSavedInThis);
  };
  const deleteBuild = () => {
    if (!selectedBuild || selectedBuild.source === "reference") return;
    setBuilds((current) => current.filter((build) => build.id !== selectedBuild.id));
    setCombos((current) => current.filter((combo) => combo.buildId !== selectedBuild.id));
    setSelectedBuildId(referenceBuildId);
    setBuildEditor(null);
    setNotice(copy.buildAndItsCombos);
  };

  const optimize = async () => {
    if (!selectedBuild || optimizing) return;
    setOptimizing(true); setOptimizerStep(0); setOptimizerTotal(9); setScores([]); setSearchSpace(null); setError(""); setNotice("");
    try {
      // The candidate search is only needed after an explicit optimize action.
      const { generateAplCandidates, meaningfulDpsGain, verificationTolerance } = await import("@/lib/platform/rotation/aplOptimizer");
      const search = generateAplCandidates({ aplRules, scenario, targets, allowedAbilities: abilities.map((ability) => ability.id), limit: 8 });
      const candidates = search.candidates;
      setSearchSpace(search);
      setOptimizerTotal(candidates.length + 1);
      const measured: OptimizerScore[] = [];
      const reusableBaseline = Boolean(resultMatchesCurrent && currentResult
        && currentResult.scenario === scenario
        && currentResult.fightLengthSeconds === fightLength
        && currentResult.targets === targets);
      for (let index = 0; index < candidates.length; index += 1) {
        setOptimizerStep(index + 1);
        const candidate = candidates[index];
        const candidateApl = candidate.aplRules;
        if (candidate.id === "baseline" && reusableBaseline && currentResult) {
          measured.push({ ...candidate, candidateId: candidate.id, aplRules: candidateApl, dps: currentResult.dps, result: currentResult });
          setScores([...measured].sort((a, b) => b.dps - a.dps));
          continue;
        }
        const simulationInput: Record<string, unknown> = withCharacterContext({ spec: slug, scenario, fightLengthSeconds: fightLength, targets, rules: candidate.rules, aplRules: candidateApl, skipBaseline: true }, characterSlug, dataMode);
        if (validLoadout(selectedBuild.talentLoadout)) simulationInput.talentLoadout = selectedBuild.talentLoadout;
        const result = await simulateCandidate(simulationInput, lang);
        measured.push({ ...candidate, candidateId: candidate.id, aplRules: candidateApl, label: result.accuracy?.rotationSource === "simulationcraft-default-apl" ? "SimulationCraft APL" : candidate.label, dps: result.dps, result });
        setScores([...measured].sort((a, b) => b.dps - a.dps));
      }
      const baselineScore = measured.find((score) => score.candidateId === "baseline")!;
      const measuredBest = [...measured].sort((a, b) => b.dps - a.dps)[0];
      const significance = meaningfulDpsGain(baselineScore.dps, baselineScore.result.dpsError, measuredBest.dps, measuredBest.result.dpsError);
      const winner = measuredBest.candidateId !== "baseline" && significance.meaningful ? measuredBest : baselineScore;
      winner.meaningfulGain = winner.candidateId === "baseline" ? 0 : significance.gain;
      setOptimizerStep(candidates.length + 1);
      const verificationInput: Record<string, unknown> = withCharacterContext({ spec: slug, scenario, fightLengthSeconds: fightLength, targets, rules: winner.rules, aplRules: winner.aplRules, verificationRun: true }, characterSlug, dataMode);
      if (validLoadout(selectedBuild.talentLoadout)) verificationInput.talentLoadout = selectedBuild.talentLoadout;
      const verifiedResult = await simulateCandidate(verificationInput, lang);
      const verification = verificationTolerance(winner.result.dps, winner.result.dpsError, verifiedResult.dps, verifiedResult.dpsError);
      if (!verification.stable) throw new Error(ru ? `Победитель не прошёл повторную проверку: расхождение ${Math.round(verification.absoluteDelta)} DPS.` : `The winner failed verification: ${Math.round(verification.absoluteDelta)} DPS difference.`);
      winner.result = verifiedResult;
      winner.dps = verifiedResult.dps;
      winner.verified = true;
      winner.verificationDelta = verification.absoluteDelta;
      setScores([winner, ...measured.filter((score) => score !== winner).sort((a, b) => b.dps - a.dps)]);
      const timestamp = now();
      const sequence = winner.result.recommendedSequence?.length
        ? winner.result.recommendedSequence.slice(0, 16)
        : winner.result.casts.filter((cast) => cast.lane !== "proc").sort((a, b) => a.time - b.time).slice(0, 16).map((cast) => cast.abilityId);
      const encounterTargets = scenario === "aoe" ? targets : 1;
      const existing = combos.find((combo) => combo.buildId === selectedBuild.id && combo.scenario === scenario && (combo.targetCount ?? (combo.scenario === "aoe" ? 3 : 1)) === encounterTargets);
      const encounterName = rotationScenarioLabel(scenario, lang, encounterTargets);
      const combo: SavedRotationCombo = {
        id: existing?.id ?? id(), name: existing?.name ?? `${selectedBuild.name} · ${encounterName}`,
        nameSource: existing ? existing.nameSource : "generated",
		buildId: selectedBuild.id, buildName: selectedBuild.name, scenario, targetCount: encounterTargets, rules: [...winner.rules], aplRules: structuredClone(winner.aplRules), sequence, sequenceSource: "simulation-trace", abilities: winner.result.abilities,
        dps: winner.dps, engine: winner.result.engine, verified: true, verificationDelta: verification.absoluteDelta, createdAt: existing?.createdAt ?? timestamp, updatedAt: timestamp,
      };
      setCombos((current) => existing ? current.map((item) => item.id === existing.id ? combo : item) : [combo, ...current]);
      setReadyComboId(combo.id);
      setNotice(copy.theWinnerWasVerified);
      onOptimized(winner.result, combo);
    } catch (reason) {
      setError(reason instanceof Error && !(reason instanceof TypeError) ? reason.message : copy.couldNotFinishThe);
    } finally {
      setOptimizing(false);
    }
  };

  const editCombo = (combo: SavedRotationCombo) => { setEditingComboId(combo.id); setComboName(comboLabel(combo)); setComboSequence([...combo.sequence]); };
  const saveCombo = () => {
    if (!editingComboId || !comboName.trim() || !comboSequence.length) return;
    setCombos((current) => current.map((combo) => combo.id === editingComboId ? { ...combo, name: comboName.trim(), nameSource: "custom", sequence: [...comboSequence], sequenceSource: "custom-apl", updatedAt: now() } : combo));
    setEditingComboId(null);
    setNotice(copy.comboUpdated);
  };
  const exportCombo = async (combo: SavedRotationCombo) => {
    const tag = encodeShareTag({ v: 1, spec: slug, name: comboLabel(combo), scenario: combo.scenario, targetCount: combo.targetCount, rules: combo.rules, aplRules: combo.aplRules, sequence: combo.sequence });
    setShareTag(tag);
    try {
      await copyText(tag);
      setNotice(copy.rotationTagCopiedSend);
    } catch {
      setNotice(copy.theTagIsReady);
    }
  };
  const importCombo = () => {
    const payload = decodeShareTag(shareTag);
    const allowed = new Set(abilities.map((ability) => ability.id));
    const valid = payload && payload.spec === slug
      && payload.name.trim().length > 0 && payload.name.length <= 64
      && (payload.targetCount === undefined || (Number.isInteger(payload.targetCount) && payload.targetCount >= 1 && payload.targetCount <= 8))
      && payload.rules.length > 0 && payload.rules.length <= 10 && new Set(payload.rules).size === payload.rules.length
      && payload.sequence.length > 0 && payload.sequence.length <= 32
      && payload.rules.every((ability) => allowed.has(ability)) && payload.sequence.every((ability) => allowed.has(ability))
      && (payload.aplRules === undefined || (Array.isArray(payload.aplRules) && validateAplRules(payload.aplRules, [...allowed]).valid
        && payload.aplRules.length === payload.rules.length
        && payload.aplRules.every((rule, index) => rule.abilityId === payload.rules[index])));
    if (!valid || !selectedBuild) {
      setError(copy.theTagIsInvalid);
      return;
    }
    const timestamp = now();
    const combo: SavedRotationCombo = {
      id: id(), name: payload.name.trim(), buildId: selectedBuild.id, buildName: selectedBuild.name,
      scenario: payload.scenario, targetCount: payload.targetCount ?? (payload.scenario === "aoe" ? 3 : 1), rules: [...payload.rules], aplRules: payload.aplRules ? structuredClone(payload.aplRules) : undefined, sequence: [...payload.sequence],
      sequenceSource: "imported-tag", dps: 0, engine: "imported-tag", createdAt: timestamp, updatedAt: timestamp,
    };
    setCombos((current) => [combo, ...current]);
    setReadyComboId(combo.id);
    setShareTag("");
    setError("");
    setNotice(copy.rotationImportedRunA);
  };
  const saveCurrentPriority = () => {
    if (!selectedBuild) return;
    const timestamp = now();
    const measured = resultMatchesCurrent ? currentResult : null;
    const combo: SavedRotationCombo = {
      id: id(),
      name: `${selectedBuild.name} · ${rotationScenarioLabel(scenario, lang, scenario === "aoe" ? targets : 1)}`,
      nameSource: "generated",
      buildId: selectedBuild.id,
      buildName: selectedBuild.name,
      scenario,
      targetCount: scenario === "aoe" ? targets : 1,
      rules: [...rules],
      aplRules: structuredClone(aplRules),
      sequence: measured?.recommendedSequence?.length ? measured.recommendedSequence.slice(0, 24) : [...rules],
      sequenceSource: measured ? "simulation-trace" : aplRules.every((rule) => rule.source === "maintained") ? "maintained-apl" : "custom-apl",
      abilities: measured?.abilities,
      dps: measured?.dps ?? 0,
      engine: measured?.engine ?? "not-simulated",
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    setCombos((current) => [combo, ...current]);
    setReadyComboId(combo.id);
    setNotice(measured ? copy.rotationAndSimulatedDps : copy.panelSavedRunSimulationcraft);
  };
  const moveComboStep = (index: number, direction: -1 | 1) => setComboSequence((current) => {
    const target = index + direction;
    if (target < 0 || target >= current.length) return current;
    const next = [...current]; [next[index], next[target]] = [next[target], next[index]]; return next;
  });
  const scenarioName = rotationScenarioLabel(scenario, lang, targets);
  const targetCount = scenario === "aoe" ? targets : 1;
  const scoreTitle = (score: OptimizerScore) => {
    if (!ru) return score.label;
    if (score.mutation === "baseline") return "Текущая APL без изменений";
    if (score.mutation === "priority") return `Проверка порядка: ${score.label.replace("Priority", "места")}`;
    const abilityId = score.label.split(":")[0];
    if (score.mutation === "threshold") return `Другой порог: ${byId.get(abilityId)?.name ?? abilityId}${score.label.includes(":") ? ` → ${score.label.split(":").slice(1).join(":").trim()}` : ""}`;
    return `Другое состояние эффекта: ${byId.get(abilityId)?.name ?? abilityId}`;
  };
  const scoreReason = (score: OptimizerScore) => ru
    ? score.mutation === "baseline" ? "точка сравнения" : score.mutation === "priority" ? "поменяны местами только две соседние способности" : score.mutation === "threshold" ? "изменён только один ближайший порог" : "изменено только одно условие бафа или кулдауна"
    : score.reason;

  return (
    <>
      <section className={`${styles.panel} ${styles.settings}`} aria-labelledby="build-studio-title">
        <header className={styles.panelHeader}>
          <h2 id="build-studio-title">{sectionTitle}</h2>
          <button type="button" className={styles.quiet} onClick={onReset} disabled={simulating || optimizing}><RotateCcw aria-hidden="true" />{copy.reset}</button>
        </header>

        <label className={styles.field}><span>{copy.talentLoadout}</span><AtlasSelect value={selectedBuildId} disabled={optimizing || buildEditor !== null} onChange={(event) => { setSelectedBuildId(event.target.value); setScores([]); setReadyComboId(null); setError(""); }}>{builds.map((build) => <option key={build.id} value={build.id}>{build.name}</option>)}</AtlasSelect></label>
        {!buildEditor && selectedBuild ? <div className={styles.buttonRow}>
          <Link href={talentCalculatorHref} prefetch={false}><TalentsIcon aria-hidden="true" />{copy.chooseTalents}</Link>
          <button type="button" onClick={selectedBuild.source === "reference" ? openNewBuild : openBuildEdit}>{selectedBuild.source === "reference" ? <ClipboardPaste aria-hidden="true" /> : <Edit3 aria-hidden="true" />}{copy.pasteString}</button>
        </div> : null}
        {buildEditor ? <>
          <label className={styles.field}><span>{copy.buildName}</span><input value={buildName} maxLength={48} autoFocus onChange={(event) => setBuildName(event.target.value)} /></label>
          <label className={styles.field}><span>{copy.wowTalentImportString}</span><textarea value={talentLoadout} spellCheck={false} rows={3} onChange={(event) => setTalentLoadout(event.target.value.replace(/\s/g, ""))} placeholder={slug === "fury-warrior" ? `${FURY_REFERENCE_LOADOUT.slice(0, 28)}…` : copy.pasteAnImportString} /></label>
          <div className={styles.buttonRow}>
            <button type="button" data-primary="" onClick={saveBuild}><Save aria-hidden="true" />{copy.saveBuild}</button>
            <button type="button" onClick={() => { setBuildEditor(null); setError(""); }}>{copy.cancel}</button>
            {buildEditor === "edit" ? <button type="button" onClick={deleteBuild}><Trash2 aria-hidden="true" />{copy.delete}</button> : null}
          </div>
        </> : null}

        <div className={styles.segments} role="radiogroup" aria-label={copy.encounterType}>
          {(["single-target", "aoe", "execute"] as const).map((item) => <button key={item} type="button" role="radio" aria-checked={scenario === item} onClick={() => { setScores([]); setReadyComboId(null); onScenarioChange(item); }} disabled={optimizing}>{item === "single-target" ? copy.singleTarget : item === "aoe" ? copy.aoe : copy.execute}</button>)}
        </div>
        <div className={styles.pair}>
          <label className={styles.field}><span>{copy.duration}</span><AtlasSelect value={fightLength} disabled={optimizing} onChange={(event) => { setScores([]); setReadyComboId(null); onFightLengthChange(Number(event.target.value)); }}><option value="60">1:00</option><option value="120">2:00</option><option value="180">3:00</option><option value="300">5:00</option></AtlasSelect></label>
          <label className={styles.field}><span>{copy.targets}</span><AtlasSelect value={targetCount} disabled={optimizing || scenario !== "aoe"} onChange={(event) => { setScores([]); setReadyComboId(null); onTargetsChange(Number(event.target.value)); }}>{(scenario === "aoe" ? [2, 3, 5, 8] : [1]).map((value) => <option key={value} value={value}>{value}</option>)}</AtlasSelect></label>
        </div>

        <div className={styles.run}>
          <button type="button" data-primary="" onClick={onSimulate} disabled={simulating || optimizing || buildEditor !== null} aria-busy={simulating || undefined}><Play aria-hidden="true" />{simulateLabel}</button>
          <button type="button" onClick={() => void optimize()} disabled={optimizing || buildEditor !== null}><Search aria-hidden="true" />{optimizing ? copy.variant(optimizerStep, optimizerTotal) : copy.findBestCombo}</button>
          {optimizing ? <progress aria-label={copy.findingTheBestCombo} max={optimizerTotal || 1} value={optimizerStep} /> : null}
        </div>
      </section>

      {(notice || error || workspace.message || workspace.syncState === "saving") ? <div className={styles.wide} role={error ? "alert" : "status"}><AtlasNotice tone={error ? "caution" : "info"}>{error || notice || workspace.message || copy.savingToAccount}</AtlasNotice></div> : null}

      {latestCombo && !optimizing ? <section className={`${styles.panel} ${styles.wide}`} aria-labelledby="ready-combo-title">
        <header className={styles.panelHeader}>
          <h2 id="ready-combo-title">{copy.comboReady}{latestCombo.dps > 0 ? `: ${compactDps(latestCombo.dps)} DPS` : ""}</h2>
          <div className={styles.buttonRow}>
            <button type="button" onClick={() => editCombo(latestCombo)}><Edit3 aria-hidden="true" />{copy.editOrder}</button>
            <button type="button" data-primary="" onClick={() => onUseCombo(trainingCombo(latestCombo))}><Dumbbell aria-hidden="true" />{copy.startA30Second}</button>
          </div>
        </header>
        <ol className={styles.sequence} aria-label={copy.readySequence}>{latestCombo.sequence.map((abilityId, index) => {
          const ability = byId.get(abilityId);
          return ability ? <li key={`${abilityId}-${index}`} className={styles.readyComboStep}><b>{index + 1}</b><AbilityIcon ability={ability} size="sm" /><span className={styles.readyComboName}>{ability.name}</span></li> : null;
        })}</ol>
      </section> : null}

      {scores.length > 0 && !optimizing ? <details className={`${styles.panel} ${styles.wide} ${styles.optimizerDetails}`} open>
        <summary>{copy.whyWasThisOption}</summary>
        <p>{copy.testedVariants(scores.length, searchSpace?.considered ?? scores.length, scenarioName)}</p>
        <ol className={styles.rows}>{scores.map((score, index) => <li key={JSON.stringify(score.aplRules)}><div>
          <span><strong>{scoreTitle(score)}</strong><small>{scoreReason(score)} · {score.rules.slice(0, 3).map((rule) => byId.get(rule)?.name ?? rule).join(" → ")}</small></span>
          <b>{compactDps(score.dps)}{index === 0 ? <small>{score.verified ? (ru ? `проверен · Δ ${Math.round(score.verificationDelta ?? 0)} · ±${Math.ceil(score.result.dpsError ?? 0)}` : `verified · Δ ${Math.round(score.verificationDelta ?? 0)} · ±${Math.ceil(score.result.dpsError ?? 0)}`) : copy.selected}</small> : null}</b>
        </div></li>)}</ol>
      </details> : null}

      {children}

      <details className={`${styles.panel} ${styles.wide} ${styles.comboLibrary}`} open={Boolean(editingComboId) || buildCombos.length > 0}>
        <summary>{copy.comboArsenal}{buildCombos.length ? ` (${buildCombos.length})` : ""}</summary>
        <div className={styles.libraryTools}>
          <button type="button" onClick={saveCurrentPriority}><Save aria-hidden="true" />{copy.saveRotation}</button>
          <div className={styles.inlineForm}><input aria-label={copy.rotationTag} value={shareTag} onChange={(event) => setShareTag(event.target.value)} placeholder={copy.pasteAGld1Tag} /><button type="button" disabled={!shareTag.trim()} onClick={importCombo}><ClipboardPaste aria-hidden="true" />{copy.import}</button></div>
        </div>
        {buildCombos.length ? <ul className={styles.combos}>{buildCombos.map((combo) => editingComboId === combo.id ? <li key={combo.id} className={styles.comboEditor}>
          <label className={styles.field}><span>{copy.comboName}</span><input value={comboName} maxLength={64} onChange={(event) => setComboName(event.target.value)} /></label>
          <ol>{comboSequence.map((abilityId, index) => { const ability = byId.get(abilityId); return ability ? <li key={`${abilityId}-${index}`}><b>{index + 1}</b><AbilityIcon ability={ability} size="sm" /><span>{ability.name}</span><span className={styles.rowActions}><button type="button" aria-label={`${copy.moveUp}: ${ability.name}`} disabled={index === 0} onClick={() => moveComboStep(index, -1)}><ArrowUp /></button><button type="button" aria-label={`${copy.moveDown}: ${ability.name}`} disabled={index === comboSequence.length - 1} onClick={() => moveComboStep(index, 1)}><ArrowDown /></button><button type="button" aria-label={`${copy.remove}: ${ability.name}`} disabled={comboSequence.length <= 1} onClick={() => setComboSequence((current) => current.filter((_, step) => step !== index))}><X /></button></span></li> : null; })}</ol>
          <div className={styles.inlineForm}><AtlasSelect aria-label={copy.abilityToAdd} value={addAbility} onChange={(event) => setAddAbility(event.target.value)}>{abilities.filter((ability) => ability.id !== "bloodlust").map((ability) => <option key={ability.id} value={ability.id}>{ability.name}</option>)}</AtlasSelect><button type="button" onClick={() => addAbility && setComboSequence((current) => [...current, addAbility])}><Plus aria-hidden="true" />{copy.addStep}</button></div>
          <div className={styles.buttonRow}><button type="button" data-primary="" onClick={saveCombo}><Save aria-hidden="true" />{copy.saveChanges}</button><button type="button" onClick={() => setEditingComboId(null)}>{copy.cancel}</button></div>
        </li> : <li key={combo.id} className={styles.comboCard}>
          <div><strong>{comboLabel(combo)}</strong><small>{combo.dps > 0 ? `${compactDps(combo.dps)} DPS` : copy.dpsNotSimulated}{combo.verified ? ` · ${copy.verified}` : ""} · {rotationScenarioLabel(combo.scenario, lang, combo.targetCount)} · {new Date(combo.updatedAt).toLocaleDateString(copy.numberLocale)}</small></div>
          <ol aria-label={copy.abilitySequence}>{combo.sequence.slice(0, 10).map((abilityId, index) => { const ability = byId.get(abilityId); return ability ? <li key={`${abilityId}-${index}`}><AbilityIcon ability={ability} size="sm" /></li> : null; })}{combo.sequence.length > 10 ? <li>+{combo.sequence.length - 10}</li> : null}</ol>
          <div className={styles.buttonRow}>
            <button type="button" onClick={() => onUseCombo(trainingCombo(combo))}><Dumbbell aria-hidden="true" />{copy.trainNow}</button>
            <button type="button" aria-label={`${copy.share}: ${comboLabel(combo)}`} onClick={() => void exportCombo(combo)}><Share2 aria-hidden="true" />{copy.share}</button>
            <button type="button" aria-label={`${copy.edit}: ${comboLabel(combo)}`} onClick={() => editCombo(combo)}><Edit3 aria-hidden="true" />{copy.edit}</button>
            <button type="button" aria-label={`${copy.delete}: ${comboLabel(combo)}`} onClick={() => setCombos((current) => current.filter((item) => item.id !== combo.id))}><Trash2 aria-hidden="true" />{copy.delete}</button>
          </div>
        </li>)}</ul> : null}
      </details>
    </>
  );
}
