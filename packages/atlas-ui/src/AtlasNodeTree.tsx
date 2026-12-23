"use client";

import { useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import clsx from "clsx";
import { isFull, isOpen, maxRankOf, nodeTowards, rankOf, spentRanks, stepRank, type AtlasTreeNode, type AtlasTreeRanks } from "./nodeTree";
import styles from "./AtlasNodeTree.module.css";

export { atlasTreeHolds, type AtlasTreeNode, type AtlasTreeRanks } from "./nodeTree";

/**
 * A talent or skill tree to read or to fill. A press adds a rank, a right press or Backspace takes one back, arrows walk
 * to the nearest node. A rank that later nodes stand on cannot be taken. On a touch screen give a way to clear the tree.
 */
export function AtlasNodeTree({ label, nodes, ranks, onRanksChange, points = Infinity, aspect = "1 / 1", className }: {
  label: string;
  /** The talents with their places and what opens them. */
  nodes: readonly AtlasTreeNode[];
  /** Ranks taken, by the id of the node. */
  ranks: AtlasTreeRanks;
  /** Makes the tree editable; gets the new ranks. Without it the tree shows a build. */
  onRanksChange?: (ranks: AtlasTreeRanks) => void;
  /** How many ranks can be spent in all. */
  points?: number;
  /** Width to height of the tree. */
  aspect?: string;
  /** @deprecated No effect: the tree has no words of its own. */
  locale?: "en" | "ru";
  className?: string;
}) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const [tab, setTab] = useState(nodes[0]?.id);
  const spent = spentRanks(nodes, ranks);

  function change(node: AtlasTreeNode, step: 1 | -1) {
    const next = stepRank(nodes, ranks, node, step, points);
    if (next) onRanksChange?.(next);
  }
  function keys(event: KeyboardEvent<HTMLButtonElement>, node: AtlasTreeNode) {
    if (event.key === "Backspace" || event.key === "Delete" || event.key === "-") change(node, -1);
    else if (event.key === "+") change(node, 1);
    else if (event.key.startsWith("Arrow")) {
      const next = nodeTowards(nodes, node, event.key);
      if (next) event.currentTarget.parentElement?.querySelector<HTMLElement>(`[data-node="${CSS.escape(next.id)}"]`)?.focus();
    } else return;
    event.preventDefault();
  }

  return (
    <div className={clsx(styles.tree, className)} style={{ aspectRatio: aspect }} role="group" aria-label={label}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {nodes.flatMap((node) => (node.after ?? []).map((id) => {
          const from = byId.get(id);
          return from ? <line key={`${id}/${node.id}`} x1={from.x} y1={from.y} x2={node.x} y2={node.y} data-lit={isFull(from, ranks) && rankOf(ranks, node.id) > 0 ? "" : undefined} /> : null;
        }))}
      </svg>
      {nodes.map((node) => {
        const rank = rankOf(ranks, node.id), max = maxRankOf(node);
        const state = rank >= max ? "full" : rank ? "part" : isOpen(node, nodes, ranks) && spent < points ? "open" : "locked";
        return (
          <button key={node.id} type="button" className={styles.node} data-node={node.id} data-state={state} data-shape={node.shape ?? "square"} style={{ left: `${node.x}%`, top: `${node.y}%` } as CSSProperties}
            tabIndex={tab === node.id ? 0 : -1} aria-pressed={rank > 0} aria-disabled={state === "locked" || !onRanksChange || undefined} title={node.name}
            aria-label={`${node.name}, ${rank}/${max}`}
            onFocus={() => setTab(node.id)} onClick={() => change(node, 1)} onKeyDown={(event) => keys(event, node)}
            onContextMenu={onRanksChange ? (event: MouseEvent) => { event.preventDefault(); change(node, -1); } : undefined}>
            <span className={styles.art} aria-hidden="true">{node.image ? <img src={node.image} alt="" width={44} height={44} loading="lazy" draggable={false} /> : node.icon}</span>
            {max > 1 ? <span className={styles.rank} aria-hidden="true">{rank}/{max}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
