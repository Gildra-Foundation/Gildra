"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, GripVertical, Plus, RotateCcw, X } from "lucide-react";
import type { RotationAbility, RotationAplOptions, RotationAplRule } from "@/lib/platform/rotation/types";
import type { Lang } from "@/lib/i18n";
import { rotationT as t } from "@/lib/platform/rotation/rotationDictionary";
import { AbilityIcon } from "./AbilityIcon";
import { AplConditionEditor, conditionSummary } from "./AplConditionEditor";
import styles from "./rotationLab.module.css";
import { priorityEditorCopy } from "./priorityEditorCopy";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";

/** The rotation itself: abilities from the first to press to the last, with the condition of each. */
export function PriorityEditor({ abilities, rules, aplRules, aplOptions, lang, onChange, onAplChange, onReset, interactionsDisabled = false }: {
  abilities: RotationAbility[];
  rules: string[];
  aplRules: RotationAplRule[];
  aplOptions: RotationAplOptions;
  lang: Lang;
  onChange: (rules: string[]) => void;
  onAplChange: (rules: RotationAplRule[]) => void;
  onReset: () => void;
  interactionsDisabled?: boolean;
}) {
  const tr = t(lang);
  const copy = priorityEditorCopy[lang];
  const [dragging, setDragging] = useState<string | null>(null);
  const [abilityToAdd, setAbilityToAdd] = useState("");
  const [editingRule, setEditingRule] = useState<string | null>(null);
  const byId = new Map(abilities.map((ability) => [ability.id, ability]));
  const move = (from: number, to: number) => {
    if (to < 0 || to >= rules.length) return;
    const next = [...rules];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };
  const drop = (target: string) => {
    if (dragging && dragging !== target) move(rules.indexOf(dragging), rules.indexOf(target));
    setDragging(null);
  };
  const missing = abilities.filter((ability) => ability.id !== "bloodlust" && !rules.includes(ability.id));
  const selectedMissing = missing.find((ability) => ability.id === abilityToAdd) ?? missing[0];

  return (
    <section className={`${styles.panel} ${styles.priorityPanel}`} aria-labelledby="priority-rules-title">
      <header className={styles.panelHeader}>
        <h2 id="priority-rules-title">{tr("Priority rules")}</h2>
        <button type="button" className={styles.quiet} onClick={onReset} disabled={interactionsDisabled}><RotateCcw aria-hidden="true" />{tr("Reset")}</button>
      </header>
      <ol className={styles.ruleList}>
        {rules.map((id, index) => {
          const ability = byId.get(id);
          const aplRule = aplRules.find((rule) => rule.abilityId === id);
          if (!ability) return null;
          return (
            <li key={id} draggable={!interactionsDisabled} onDragStart={() => setDragging(id)} onDragEnd={() => setDragging(null)} onDragOver={(event) => event.preventDefault()} onDrop={() => drop(id)} data-dragging={dragging === id || undefined}>
              <GripVertical className={styles.grip} aria-hidden="true" />
              <b>{index + 1}</b>
              <AbilityIcon ability={ability} size="sm" />
              <button type="button" className={styles.ruleName} disabled={!aplRule} aria-expanded={aplRule ? editingRule === id : undefined} onClick={() => setEditingRule((current) => current === id ? null : id)}>
                <strong>{ability.name}</strong>
                {aplRule?.conditions.length ? <small>{aplRule.conditions.map((condition) => conditionSummary(condition, lang, byId, aplOptions.labels)).join(" · ")}</small> : null}
                <span>{copy.editConditions}</span>
              </button>
              <span className={styles.rowActions}>
                <button type="button" onClick={() => move(index, index - 1)} disabled={interactionsDisabled || index === 0} aria-label={`${tr("Move up")}: ${ability.name}`}><ChevronUp /></button>
                <button type="button" onClick={() => move(index, index + 1)} disabled={interactionsDisabled || index === rules.length - 1} aria-label={`${tr("Move down")}: ${ability.name}`}><ChevronDown /></button>
                <button type="button" onClick={() => onChange(rules.filter((rule) => rule !== id))} disabled={interactionsDisabled || rules.length <= 1} aria-label={`${copy.removeFromPanel}: ${ability.name}`}><X /></button>
              </span>
              {editingRule === id && aplRule ? <AplConditionEditor rule={aplRule} options={aplOptions} abilities={abilities} lang={lang} disabled={interactionsDisabled} onChange={(next) => onAplChange(aplRules.map((item) => item.id === next.id ? next : item))} /> : null}
            </li>
          );
        })}
      </ol>
      {missing.length ? (
        <div className={styles.inlineForm}>
          <AtlasSelect aria-label={copy.abilityToAdd} value={selectedMissing?.id ?? ""} disabled={interactionsDisabled || rules.length >= 10} onChange={(event) => setAbilityToAdd(event.target.value)}>{missing.map((ability) => <option key={ability.id} value={ability.id}>{ability.name}</option>)}</AtlasSelect>
          <button type="button" disabled={interactionsDisabled || rules.length >= 10 || !selectedMissing} onClick={() => selectedMissing && onChange([...rules, selectedMissing.id])}><Plus aria-hidden="true" />{tr("Add rule")}</button>
        </div>
      ) : null}
    </section>
  );
}
