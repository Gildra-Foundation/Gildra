import type { CSSProperties } from "react";
import { ResilientImage } from "@/components/media/ResilientImage";
import { talentText, type TalentLang } from "@/components/talents/talentLocale";
import styles from "@/components/wow/audit/characterTalentSimulator.module.css";
import type { TalentCalculatorData, TalentKind } from "@/lib/talentCalculatorTypes";
import { UNVERIFIED_ICON } from "@/lib/talentIcons";
import { nodeShape, type TreeGeometry } from "@/lib/talentLoadoutState";
import { nodeLock, type BuildEdit } from "./talentBuildEdit";

export function TalentIcon({ src, size = 56, className, eager = false }: { src?: string; size?: number; className?: string; eager?: boolean }) {
  return <ResilientImage src={src || UNVERIFIED_ICON} alt="" width={size} height={size} className={className} loading={eager ? "eager" : "lazy"} draggable={false} fallback={<img src={UNVERIFIED_ICON} alt="" width={size} height={size} className={className} />} />;
}

type Props = {
  data: TalentCalculatorData;
  kind: TalentKind;
  title: string;
  icon?: string;
  geometry: TreeGeometry;
  spent: number;
  budget: number;
  edit: BuildEdit;
  baseline: BuildEdit;
  active: boolean;
  focusedId: string | null;
  lang: TalentLang;
};

/** One tree of the edited build; the forest around it hears the clicks, the keys and the hover. */
export function TalentBuildTree({ data, kind, title, icon, geometry, spent, budget, edit, baseline, active, focusedId, lang }: Props) {
  return <article className={styles.tree} data-tree={kind} data-active={active || undefined} aria-label={`${title}, ${spent}/${budget}`}>
    <header className={styles.treeHead}>
      <span className={styles.emblem} aria-hidden="true">{icon ? <TalentIcon src={icon} size={kind === "hero" ? 44 : 36} eager /> : null}</span>
      <h3>{title}</h3>
      <span className={styles.points} data-full={spent >= budget || undefined}><b>{spent}</b>/{budget}</span>
    </header>
    <div className={styles.canvas} style={{ "--cells-x": geometry.cellsX, "--cells-y": geometry.cellsY } as CSSProperties}>
      <svg className={styles.lines} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {geometry.edges.map(([from, to]) => {
          const fromSelected = (edit.ranks.get(from.id) ?? 0) > 0;
          const toSelected = (edit.ranks.get(to.id) ?? 0) > 0;
          return <line key={`${from.id}-${to.id}`} data-state={fromSelected && toSelected ? "lit" : fromSelected ? "open" : undefined} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />;
        })}
      </svg>
      {data.trees[kind].nodes.map((node) => {
        const rank = edit.ranks.get(node.id) ?? 0;
        const lock = rank ? "" : nodeLock(data, edit.ranks, node, lang);
        const selectedChoice = edit.choices.get(node.id);
        const choiceIndex = Math.max(0, node.choices.findIndex((entry) => entry.externalId === selectedChoice));
        const choice = node.choices[choiceIndex] ?? node.choices[0];
        const before = baseline.ranks.get(node.id) ?? 0;
        const diff = rank > before ? "added" : rank < before ? "removed" : rank && selectedChoice !== baseline.choices.get(node.id) ? "added" : undefined;
        const split = node.nodeType === "choice" && !rank && node.choices.length > 1;
        return <button
          key={node.id}
          type="button"
          className={styles.node}
          data-talent-node={node.id}
          data-shape={nodeShape(node)}
          data-state={rank ? (rank < node.maxRanks ? "partial" : "selected") : lock ? "locked" : "open"}
          data-diff={diff}
          data-focused={focusedId === node.id || undefined}
          style={{ left: `${node.x}%`, top: `${node.y}%` }}
          aria-pressed={rank > 0}
          aria-disabled={Boolean(lock)}
          aria-label={`${node.choices.length > 1 && !rank ? node.choices.map((entry) => entry.name).join(" / ") : choice?.name ?? talentText(lang, "Талант")}, ${rank}/${node.maxRanks}${lock ? `, ${lock}` : ""}`}
        >
          <span className={styles.art} aria-hidden="true">
            {split ? <><TalentIcon src={node.choices[0].iconUrl} className={styles.splitA} /><TalentIcon src={node.choices[1].iconUrl} className={styles.splitB} /></> : <TalentIcon src={choice?.iconUrl} />}
          </span>
          {node.maxRanks > 1 ? <span className={styles.pips} aria-hidden="true">{Array.from({ length: node.maxRanks }, (_, index) => <i key={index} data-on={index < rank || undefined} />)}</span> : null}
        </button>;
      })}
    </div>
  </article>;
}
