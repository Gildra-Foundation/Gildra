"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { AlertTriangle, ArrowLeftRight, Check, Copy, Minus, Plus, RotateCcw } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasSegmented } from "@gildra/atlas-ui/AtlasSegmented";
import { copyText } from "@gildra/atlas-ui/clipboard";
import { talentText, localizedTalentScenarios, type TalentLang } from "@/components/talents/talentLocale";
import { TalentDescription } from "@/components/talents/TalentDescription";
import { TalentTip, type TalentTipHandle } from "@/components/talents/TalentTip";
import { CharacterBuildManager } from "@/components/wow/audit/CharacterBuildManager";
import { CharacterTalentOptimizer } from "@/components/wow/audit/CharacterTalentOptimizer";
import styles from "@/components/wow/audit/characterTalentSimulator.module.css";
import tools from "@/components/wow/audit/characterTools.module.css";
import type { TalentCalculatorData, TalentKind, TalentNode } from "@/lib/talentCalculatorTypes";
import { TALENT_KINDS, treeGeometry } from "@/lib/talentLoadoutState";
import { getTalentSpecTheme } from "@/lib/talentSpecThemes";
import { placeTooltipAbove } from "@/lib/talentTooltipPlacement";
import type { TalentScenarioId } from "@/lib/wow/testCharacterTalentAudit";
import { talentPointBudgets } from "@/lib/wowTalentLoadout";
import { compareBuilds, editOfLoadout, nodeLock, spentIn, startingEdit, talentChangeSet, withEditedRank, withNextChoice, type BuildEdit } from "./talentBuildEdit";
import { talentBuildCalculatorCopy } from "./talentBuildCalculatorCopy";
import { TalentBuildTree, TalentIcon } from "./TalentBuildTree";
import { TalentChangeSet, TalentSimulationResult } from "./TalentSimulationResult";
import { useTalentSimulation, type CombatStats } from "./useTalentSimulation";

const defaultStats: CombatStats = { primary: 0, crit: 0, haste: 0, mastery: 0, versatility: 0 };

type SimulatorProps = { data: TalentCalculatorData | null; specSlug: string; loadout?: string; onCandidateLoadoutChange?: (loadout: string) => void; localePrefix?: "" | "/ru" } & (
  { mode?: "character"; characterSlug: string; baseStats?: CombatStats; scenario: TalentScenarioId; onScenarioChange: (scenario: TalentScenarioId) => void; dataMode: "fixture" | "battle-net"; snapshotKey?: string; readOnly?: never } |
  { mode: "shared"; readOnly: boolean; characterSlug?: never; baseStats?: never; scenario?: never; onScenarioChange?: never; dataMode?: never; snapshotKey?: never }
);
const keepScenario = () => {};

export function TalentBuildCalculator({ data, ...props }: SimulatorProps) {
  const lang: TalentLang = props.localePrefix === "" ? "en" : "ru";
  const { dataMode = "battle-net", loadout } = props;
  const baseline = useMemo(() => data ? startingEdit(data, loadout, dataMode === "fixture") : null, [data, dataMode, loadout]);
  if (!data || !baseline) return <section className={styles.shell}><p className={styles.empty} role="status"><AlertTriangle aria-hidden="true" /><b>{talentText(lang, "Battle.net не отдал активный билд")}</b><span>{talentText(lang, "Переключите специализацию в игре и обновите профиль.")}</span></p></section>;
  return <BuildEditor {...props} data={data} baseline={baseline} lang={lang} />;
}

function BuildEditor({ data, baseline, lang, characterSlug = "", specSlug, loadout, baseStats = defaultStats, scenario = "mythic-plus", onScenarioChange = keepScenario, onCandidateLoadoutChange, dataMode = "battle-net", snapshotKey = "initial", mode = "character", readOnly = false }: SimulatorProps & { data: TalentCalculatorData; baseline: BuildEdit; lang: TalentLang }) {
  const shared = mode === "shared";
  const copy = talentBuildCalculatorCopy[lang];
  const talentScenarios = useMemo(() => localizedTalentScenarios(lang).filter((entry) => entry.group === "PvE"), [lang]);
  // An edit belongs to the build it started from: another profile or tree starts from its own.
  const [made, setMade] = useState<{ from: BuildEdit; edit: BuildEdit } | null>(null);
  const edit = made?.from === baseline ? made.edit : baseline;
  const setEdit = (next: BuildEdit) => setMade({ from: baseline, edit: next });
  const [activeTree, setActiveTree] = useState<TalentKind>("spec");
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);
  const tooltip = useRef<TalentTipHandle>(null);
  const geometry = useMemo(() => ({ class: treeGeometry(data.trees.class), hero: treeGeometry(data.trees.hero), spec: treeGeometry(data.trees.spec) }), [data]);
  const nodeById = useMemo(() => new Map(Object.values(data.trees).flatMap((entry) => entry.nodes).map((node) => [node.id, node] as const)), [data]);
  const builds = useMemo(() => compareBuilds(data, baseline, edit, loadout), [baseline, data, edit, loadout]);
  const changes = useMemo(() => talentChangeSet(data, baseline, edit, lang), [baseline, data, edit, lang]);
  const { simulation, retry } = useTalentSimulation({ builds: shared ? null : builds, specSlug, characterSlug, scenario, dataMode, gameBuild: data.buildVersion || "unknown", profileFingerprint: snapshotKey, lang });

  useEffect(() => {
    if (!readOnly && builds.candidate) onCandidateLoadoutChange?.(builds.candidate);
  }, [builds.candidate, onCandidateLoadoutChange, readOnly]);

  const budgets = talentPointBudgets(data);
  const theme = getTalentSpecTheme(specSlug);
  const edited = builds.editDistance > 0;
  const treeTitle: Record<TalentKind, string> = { class: data.className, hero: data.heroName, spec: data.specName };
  const treeIcon: Record<TalentKind, string | undefined> = { class: theme?.classIconUrl, hero: data.heroIconUrl, spec: theme?.iconUrl };
  const accent = theme ? { "--tree-accent": theme.accent, "--tree-hot": theme.hot, "--tree-rgb": theme.accentRgb } as CSSProperties : undefined;

  const cardOf = (node: TalentNode) => {
    const rank = edit.ranks.get(node.id) ?? 0;
    const choice = node.choices.find((entry) => entry.externalId === edit.choices.get(node.id)) ?? node.choices[0];
    return { node, rank, choice, lock: rank ? "" : nodeLock(data, edit.ranks, node, lang) };
  };
  const focusedNode = focusedId ? nodeById.get(focusedId) : undefined;
  const focused = focusedNode && cardOf(focusedNode);

  const setRank = (node: TalentNode, rank: number) => {
    if (readOnly || node.freeNode) return;
    const step = withEditedRank(data, baseline, edit, node, rank, lang);
    if (step.edit) { setEdit(step.edit); setFocusedId(node.id); }
    setNotice(step.notice);
  };
  const restoreBaseline = () => { setEdit(baseline); setNotice(""); };
  const loadSavedBuild = (savedLoadout: string) => {
    const saved = editOfLoadout(data, savedLoadout);
    if (!saved) return false;
    setEdit(saved);
    setFocusedId(null);
    setNotice("");
    return true;
  };
  const copyBuild = () => void copyText(builds.candidate).then(() => {
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }).catch(() => undefined);

  // One tooltip for all nodes: hover/focus only moves it, the trees do not re-render.
  const elementOf = (target: EventTarget | null) => target instanceof Element ? target.closest<HTMLElement>("[data-talent-node]") : null;
  const nodeOf = (target: EventTarget | null) => nodeById.get(elementOf(target)?.dataset.talentNode ?? "");
  const describeNode = (id: string) => {
    const node = nodeById.get(id);
    if (!node) return null;
    const { rank, choice, lock } = cardOf(node);
    const others = node.choices.filter((entry) => entry !== choice);
    return <div className={styles.tip}>
      <div className={styles.tipHead}><TalentIcon src={choice?.iconUrl} size={40} /><div><b>{choice?.name ?? talentText(lang, "Талант")}</b><span>{copy.rank} {rank}/{node.maxRanks}</span></div></div>
      {choice ? <TalentDescription talent={choice} locale={lang} /> : null}
      {others.length && rank ? <p className={styles.tipAlt}>{copy.or} {others.map((entry) => entry.name).join(", ")}</p> : null}
      {lock ? <p className={styles.tipLock}>{lock}</p> : null}
    </div>;
  };

  return <section className={styles.shell} style={accent} aria-label={shared ? undefined : talentText(lang, "Таланты")} data-talent-editor={shared ? "shared" : "character"} data-read-only={readOnly || undefined}>
    {!shared && <div className={styles.toolbar}>
      <AtlasSegmented className={styles.scenario} size="sm" fullWidth aria-label={talentText(lang, "Бой")} value={scenario} onValueChange={(value) => { const chosen = talentScenarios.find((entry) => entry.id === value); if (chosen) onScenarioChange(chosen.id); }} options={talentScenarios.map((entry) => ({ value: entry.id, label: entry.shortLabel }))} />
      <div className={styles.toolbarActions}>
        {edited ? <button type="button" className={tools.quiet} onClick={restoreBaseline}><RotateCcw aria-hidden="true" />{talentText(lang, "Вернуть исходный билд")}</button> : null}
        <AtlasButton onClick={copyBuild} disabled={!builds.candidate} icon={copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}><span aria-live="polite">{copied ? copy.copied : copy.copy}</span></AtlasButton>
      </div>
    </div>}
    {!shared && <div className={styles.results} aria-live="polite" hidden={!edited}>
      {edited ? <TalentSimulationResult lang={lang} simulation={simulation} baseStats={baseStats} scenario={scenario} onRetry={retry} /> : null}
      {changes.length ? <TalentChangeSet lang={lang} changes={changes} /> : null}
    </div>}
    <nav className={styles.trees} aria-label={talentText(lang, "Деревья талантов")}>{TALENT_KINDS.map((kind) => <button key={kind} type="button" aria-pressed={activeTree === kind} onClick={() => { setActiveTree(kind); setFocusedId(null); }}><span>{treeTitle[kind]}</span><b>{spentIn(data, edit.ranks, kind)}/{budgets[kind]}</b></button>)}</nav>
    <div
      className={styles.forest}
      style={{ "--cells-class": geometry.class.cellsX, "--cells-hero": geometry.hero.cellsX, "--cells-spec": geometry.spec.cellsX, "--fr-class": `${geometry.class.cellsX}fr`, "--fr-hero": `${geometry.hero.cellsX}fr`, "--fr-spec": `${geometry.spec.cellsX}fr` } as CSSProperties}
      onPointerOver={(event) => { if (event.pointerType === "touch") return; const node = elementOf(event.target); if (node) tooltip.current?.show(node.dataset.talentNode!, node); else tooltip.current?.hide(); }}
      onPointerLeave={() => tooltip.current?.hide()}
      onFocus={(event) => { const node = elementOf(event.target); if (node && node.matches(":focus-visible")) tooltip.current?.show(node.dataset.talentNode!, node); }}
      onBlur={() => tooltip.current?.hide()}
      onClick={(event) => {
        const node = nodeOf(event.target);
        if (!node) return;
        setFocusedId(node.id);
        // A tap opens the talent below the trees; ranks change there or with a mouse.
        if (readOnly || (event.nativeEvent as PointerEvent).pointerType === "touch") return;
        const rank = edit.ranks.get(node.id) ?? 0;
        setRank(node, rank >= node.maxRanks ? 0 : rank + 1);
      }}
      onContextMenu={(event) => {
        const node = nodeOf(event.target);
        if (!node) return;
        event.preventDefault();
        const rank = edit.ranks.get(node.id) ?? 0;
        if (!readOnly && rank) setRank(node, rank - 1);
      }}
    >
      {TALENT_KINDS.map((kind) => <TalentBuildTree key={kind} data={data} kind={kind} title={treeTitle[kind]} icon={treeIcon[kind]} geometry={geometry[kind]} spent={spentIn(data, edit.ranks, kind)} budget={budgets[kind]} edit={edit} baseline={baseline} active={activeTree === kind} focusedId={focusedId} lang={lang} />)}
    </div>
    <TalentTip ref={tooltip} render={describeNode} place={placeTooltipAbove} className={styles.tooltip} />
    {notice ? <p className={tools.status} role="status"><AlertTriangle aria-hidden="true" />{notice}</p> : null}
    {focused?.choice ? <article className={styles.details} data-testid="shared-talent-inspection">
      <TalentIcon src={focused.choice.iconUrl} size={48} />
      <div><b>{focused.choice.name}</b><TalentDescription talent={focused.choice} locale={lang} />{focused.lock ? <p className={styles.lockReason}>{focused.lock}</p> : null}</div>
      {!readOnly && !focused.node.freeNode ? <div className={styles.detailActions}>
        <button type="button" className={tools.quiet} disabled={!focused.rank} onClick={() => setRank(focused.node, focused.rank - 1)} aria-label={talentText(lang, "−1 ранг")}><Minus aria-hidden="true" /></button>
        <span>{focused.rank}/{focused.node.maxRanks}</span>
        <button type="button" className={tools.quiet} disabled={focused.rank >= focused.node.maxRanks} onClick={() => setRank(focused.node, focused.rank + 1)} aria-label={talentText(lang, "+1 ранг")}><Plus aria-hidden="true" /></button>
        {focused.node.choices.length > 1 ? <button type="button" className={tools.quiet} disabled={!focused.rank} onClick={() => setEdit(withNextChoice(edit, focused.node))}><ArrowLeftRight aria-hidden="true" />{talentText(lang, "Сменить вариант")}</button> : null}
      </div> : null}
    </article> : null}
    {!shared && <div className={styles.extras}>
      <CharacterTalentOptimizer lang={lang} data={data} characterSlug={characterSlug} specSlug={specSlug} scenario={scenario} dataMode={dataMode} resetKey={snapshotKey} onApply={loadSavedBuild} />
      <CharacterBuildManager lang={lang} characterSlug={characterSlug} specSlug={specSlug} dataMode={dataMode} buildVersion={data.buildVersion} currentLoadout={builds.candidate} scenario={scenario} onScenarioChange={onScenarioChange} onLoad={loadSavedBuild} />
    </div>}
  </section>;
}
