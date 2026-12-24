"use client";

import { useEffect, useState } from "react";
import { localizedTalentScenarios, talentText, type TalentLang } from "@/components/talents/talentLocale";
import { talentSimulationMessage } from "@/components/talents/talentSimulationMessages";
import { isCancelled, requestJson, RequestError } from "@/lib/client/request";
import { withCharacterContext } from "@/lib/platform/rotation/characterRequestContext";
import { recordCharacterRun } from "@/lib/wow/characterRunHistory";
import { talentSimulationIntegrityError } from "@/lib/wow/talentSimulationIntegrity";
import type { TalentScenarioId } from "@/lib/wow/testCharacterTalentAudit";
import type { BuildComparison } from "./talentBuildEdit";

export type CombatStats = { primary: number; crit: number; haste: number; mastery: number; versatility: number };
type Answer = {
  singleTargetDelta?: number;
  aoeDelta?: number;
  baselineSingleTargetDps?: number;
  candidateSingleTargetDps?: number;
  baselineAoeDps?: number;
  candidateAoeDps?: number;
  statDeltas?: CombatStats;
  engine?: string;
  iterations?: number;
  encounter?: { duration: number; aoeTargets: number };
  uncertainty?: { confidence: number; singleTargetDps: number; singleTargetPercent: number; aoeDps: number; aoePercent: number };
};
export type TalentSimulation = { status: "loading" } | { status: "ready"; answer: Answer } | { status: "error"; error: string };

/** Clicks come in series: the build is sent when they stop. */
const SETTLE_MS = 650;
/** The server gives SimulationCraft 50 seconds; the answer may also wait in its queue. */
const TIMEOUT_MS = 120_000;

type Params = {
  /** No builds to compare, or nothing to compare them for (a shared build): no request. */
  builds: BuildComparison | null;
  specSlug: string;
  characterSlug: string;
  scenario: TalentScenarioId;
  dataMode: "fixture" | "battle-net";
  gameBuild: string;
  profileFingerprint: string;
  lang: TalentLang;
};

/** Damage of the edited build against the player's own; a finished run of a real character goes to its history. */
export function useTalentSimulation({ builds, specSlug, characterSlug, scenario, dataMode, gameBuild, profileFingerprint, lang }: Params) {
  const [retries, setRetries] = useState(0);
  const [settled, setSettled] = useState<{ key: string; simulation: TalentSimulation } | null>(null);
  const key = builds ? `${builds.candidate}|${scenario}|${retries}` : "";

  useEffect(() => {
    if (!builds?.editDistance) return;
    const controller = new AbortController();
    const { baseline: baselineLoadout, candidate: candidateLoadout, ...edits } = builds;
    const run = async () => {
      try {
        const answer = await requestJson<Answer>("/api/wow/talent-simulation", {
          body: withCharacterContext({ spec: specSlug, scenario, candidateLoadout, baselineLoadout, ...edits }, characterSlug, dataMode),
          signal: controller.signal, timeoutMs: TIMEOUT_MS,
        });
        const { singleTargetDelta = 0, aoeDelta = 0, encounter } = answer;
        const broken = talentSimulationIntegrityError({ ...edits, singleTargetDelta, aoeDelta });
        if (broken) throw new Error(broken);
        setSettled({ key, simulation: { status: "ready", answer } });
        if (dataMode === "battle-net") void recordCharacterRun(characterSlug, specSlug, {
          kind: "talent", gameBuild, profileFingerprint,
          scenario: { id: scenario, durationSeconds: encounter?.duration ?? 60, targets: encounter?.aoeTargets ?? 1 },
          engine: answer.engine || "SimulationCraft",
          metrics: {
            baselineDps: answer.baselineSingleTargetDps,
            candidateDps: answer.candidateSingleTargetDps,
            deltaPercent: singleTargetDelta,
            aoeDps: answer.candidateAoeDps,
            aoeDeltaPercent: aoeDelta,
            confidence: answer.uncertainty?.confidence,
            iterations: answer.iterations,
          },
          label: `${talentText(lang, "Таланты")} · ${localizedTalentScenarios(lang).find((entry) => entry.id === scenario)?.label ?? scenario}`,
        }).catch(() => undefined);
      } catch (error) {
        if (isCancelled(error)) return;
        const said = error instanceof RequestError ? error.code : error instanceof Error ? error.message : "";
        setSettled({ key, simulation: { status: "error", error: talentSimulationMessage(said, lang) } });
      }
    };
    const timer = window.setTimeout(run, SETTLE_MS);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [builds, characterSlug, dataMode, gameBuild, key, lang, profileFingerprint, scenario, specSlug]);

  const simulation: TalentSimulation = settled?.key === key ? settled.simulation : { status: "loading" };
  return { simulation, retry: () => setRetries((count) => count + 1) };
}
