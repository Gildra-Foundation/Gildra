"use client";

import { useEffect, useEffectEvent, type ReactNode } from "react";
import { Minus, Plus, X } from "lucide-react";
import type { TalentChoice, TalentNode } from "@/lib/talentCalculatorTypes";
import { UNVERIFIED_ICON } from "@/lib/talentIcons";
import { TalentDescription } from "./TalentDescription";
import type { TalentCalculatorCopy, TalentCopyLang } from "./talentCalculatorCopy";
import styles from "./talentTree.module.css";

const Icon = ({ choice }: { choice?: TalentChoice }) => <img src={choice?.iconUrl || UNVERIFIED_ICON} alt="" width={40} height={40} loading="lazy" decoding="async" />;

type TalentCardModel = { node: TalentNode; rank: number; selectedChoice?: number; lockReason: string };

function kindLabel(choice: TalentChoice | undefined, copy: TalentCalculatorCopy) {
  return choice?.talentType === "active" ? copy.activeAbility : copy.passiveEffect;
}

/** Everything a player needs about one node: name, rank, what it does, the other option, and what it waits for. */
export function TalentCardBody({ model, copy, lang }: { model: TalentCardModel; copy: TalentCalculatorCopy; lang: TalentCopyLang }) {
  const { node, rank, selectedChoice, lockReason } = model;
  const rankText = copy.rankOf(rank, node.maxRanks);
  let body: ReactNode;
  if (node.nodeType === "tiered") {
    const starts = node.choices.reduce<number[]>((list, _choice, index) => [...list, index ? list[index - 1] + node.choices[index - 1].maxRanks : 1], []);
    body = <>
      <div className={styles.cardHead}><Icon choice={node.choices[0]} /><div><b>{node.choices[0]?.name ?? copy.apex}</b><span>{copy.apex} · {rankText}</span></div></div>
      {node.choices.map((choice, index) => {
        const start = starts[index];
        return <div className={styles.tier} key={choice.externalId}><small>{copy.rankRange(`${start}${choice.maxRanks > 1 ? `–${start + choice.maxRanks - 1}` : ""}`)}</small><TalentDescription talent={choice} locale={lang} /></div>;
      })}
    </>;
  } else if (node.nodeType === "choice" && node.choices.length > 1 && !rank) {
    body = node.choices.map((choice, index) => <div className={index ? styles.option : styles.card} key={choice.externalId}>
      <div className={styles.cardHead}><Icon choice={choice} /><div><b>{choice.name}</b><span>{kindLabel(choice, copy)}{index === 0 ? ` · ${rankText}` : ""}</span></div></div>
      <TalentDescription talent={choice} locale={lang} />
    </div>);
  } else {
    const choice = node.choices.find((entry) => entry.externalId === selectedChoice) ?? node.choices[0];
    const others = node.choices.filter((entry) => entry !== choice);
    body = <>
      <div className={styles.cardHead}><Icon choice={choice} /><div><b>{choice?.name ?? copy.apex}</b><span>{kindLabel(choice, copy)} · {rankText}</span></div></div>
      {choice ? <TalentDescription talent={choice} locale={lang} /> : null}
      {others.length ? <p className={styles.alt}>{copy.orChoice(others.map((entry) => entry.name).join(", "))}</p> : null}
    </>;
  }
  return <div className={styles.card}>
    {body}
    {lockReason ? <p className={styles.lock}>{lockReason}</p> : null}
  </div>;
}

type SheetProps = {
  model: TalentCardModel;
  copy: TalentCalculatorCopy;
  lang: TalentCopyLang;
  canAdd: boolean;
  onStep: (direction: 1 | -1) => void;
  onPick: (choiceId: number) => void;
  onClose: () => void;
};

/** The talent under the finger on touch screens: the card plus −/+ and the choice, docked at the bottom. */
export function TalentSheet({ model, copy, lang, canAdd, onStep, onPick, onClose }: SheetProps) {
  const { node, rank, selectedChoice } = model;
  const choice = node.nodeType === "choice" && node.choices.length > 1;
  // It closes on Escape or a tap outside the trees and itself.
  const onPointerDown = useEffectEvent((event: PointerEvent) => {
    if (event.target instanceof Element && !event.target.closest("[data-talent-sheet], [data-tree-canvas]")) onClose();
  });
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => { if (event.key === "Escape") onClose(); });
  useEffect(() => {
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => { window.removeEventListener("pointerdown", onPointerDown); window.removeEventListener("keydown", onKeyDown); };
  }, []);
  return <section className={styles.sheet} aria-label={node.choices.map((entry) => entry.name).join(copy.or)} data-talent-sheet="">
    <div className={styles.sheetHead}>
      <TalentCardBody model={model} copy={copy} lang={lang} />
      <button type="button" className={styles.close} onClick={onClose} aria-label={copy.close}><X aria-hidden="true" /></button>
    </div>
    {choice ? <div className={styles.picks} role="group" aria-label={copy.choiceKeys}>
      {node.choices.map((entry) => <button key={entry.externalId} type="button" className={styles.pick} aria-pressed={rank > 0 && selectedChoice === entry.externalId} disabled={!rank && !canAdd} onClick={() => onPick(entry.externalId)}>
        <img src={entry.iconUrl || UNVERIFIED_ICON} alt="" width={32} height={32} /><span>{entry.name}</span>
      </button>)}
    </div> : null}
    {!node.freeNode && (!choice || rank > 0) ? <div className={styles.steps}>
      <button type="button" onClick={() => onStep(-1)} disabled={!rank} aria-label={copy.removeRank}><Minus aria-hidden="true" /></button>
      <output aria-live="polite">{rank}/{node.maxRanks}</output>
      <button type="button" onClick={() => onStep(1)} disabled={!canAdd || rank >= node.maxRanks} aria-label={copy.addRank}><Plus aria-hidden="true" /></button>
    </div> : null}
  </section>;
}
