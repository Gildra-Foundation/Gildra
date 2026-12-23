"use client";

import { useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasNodeTree.module.css";

export type AtlasTreeNode = {
  id: string;
  name: string;
  /** Place on the tree, in per cent of its width and height. */
  x: number;
  y: number;
  /** A picture, or any drawing. */
  icon?: ReactNode;
  image?: string;
  maxRank?: number;
  /** Open as soon as one of these is full; without them the node is open from the start. */
  after?: readonly string[];
  shape?: "square" | "round";
};
export type AtlasTreeRanks = Readonly<Record<string, number>>;

const rankOf = (ranks: AtlasTreeRanks, id: string) => ranks[id] ?? 0;
const full = (node: AtlasTreeNode | undefined, ranks: AtlasTreeRanks) => Boolean(node && rankOf(ranks, node.id) >= (node.maxRank ?? 1));

/** Whether the build still holds: every chosen node has a full one before it. */
export function atlasTreeHolds(nodes: readonly AtlasTreeNode[], ranks: AtlasTreeRanks) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  return nodes.every((node) => !rankOf(ranks, node.id) || !node.after?.length || node.after.some((id) => full(byId.get(id), ranks)));
}

/**
 * A talent or skill tree. A press adds a rank, a right press or Backspace takes one back, arrows walk to the
 * nearest node. A rank that later nodes stand on cannot be taken. Without `onRanksChange` it shows a build.
 */
export function AtlasNodeTree({ label, nodes, ranks, onRanksChange, points = Infinity, aspect = "1 / 1", locale = "en", className }: {
  label: string;
  /** The talents with their places and what opens them. */
  nodes: readonly AtlasTreeNode[];
  /** Ranks taken, by node. */
  ranks: AtlasTreeRanks;
  /** Makes the tree editable; gets the new ranks. */
  onRanksChange?: (ranks: AtlasTreeRanks) => void;
  /** How many ranks can be spent in all. */
  points?: number;
  /** Width to height of the tree. */
  aspect?: string;
  locale?: "en" | "ru";
  className?: string;
}) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const [tab, setTab] = useState(nodes[0]?.id);
  const spent = nodes.reduce((sum, node) => sum + rankOf(ranks, node.id), 0);
  const isOpen = (node: AtlasTreeNode) => !node.after?.length || node.after.some((id) => full(byId.get(id), ranks));

  function change(node: AtlasTreeNode, step: 1 | -1) {
    if (!onRanksChange) return;
    const rank = rankOf(ranks, node.id) + step;
    if (rank < 0 || rank > (node.maxRank ?? 1) || (step === 1 && (!isOpen(node) || spent >= points))) return;
    const next = { ...ranks, [node.id]: rank };
    if (!rank) delete (next as Record<string, number>)[node.id];
    if (step === 1 || atlasTreeHolds(nodes, next)) onRanksChange(next);
  }
  function keys(event: KeyboardEvent<HTMLButtonElement>, node: AtlasTreeNode) {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (event.key === "Backspace" || event.key === "Delete" || event.key === "-") change(node, -1);
    else if (event.key === "+") change(node, 1);
    else if (way) {
      const [dx, dy] = way;
      const nearest = nodes.filter((other) => (other.x - node.x) * dx + (other.y - node.y) * dy > 1)
        .map((other) => ({ id: other.id, far: Math.abs((other.x - node.x) * dx + (other.y - node.y) * dy) + 2 * Math.abs((other.x - node.x) * dy + (other.y - node.y) * dx) }))
        .sort((a, b) => a.far - b.far)[0];
      if (nearest) {
        setTab(nearest.id);
        event.currentTarget.parentElement?.querySelector<HTMLElement>(`[data-node="${CSS.escape(nearest.id)}"]`)?.focus();
      }
    } else return;
    event.preventDefault();
  }

  return (
    <div className={clsx(styles.tree, className)} style={{ aspectRatio: aspect }} role="group" aria-label={label}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {nodes.flatMap((node) => (node.after ?? []).map((id) => {
          const from = byId.get(id);
          return from ? <line key={`${id}/${node.id}`} x1={from.x} y1={from.y} x2={node.x} y2={node.y} data-lit={full(from, ranks) && rankOf(ranks, node.id) > 0 ? "" : undefined} /> : null;
        }))}
      </svg>
      {nodes.map((node) => {
        const rank = rankOf(ranks, node.id), max = node.maxRank ?? 1;
        const state = rank >= max ? "full" : rank ? "part" : isOpen(node) && spent < points ? "open" : "locked";
        return (
          <button key={node.id} type="button" className={styles.node} data-node={node.id} data-state={state} data-shape={node.shape ?? "square"} style={{ left: `${node.x}%`, top: `${node.y}%` } as CSSProperties}
            tabIndex={tab === node.id ? 0 : -1} aria-pressed={rank > 0} aria-disabled={state === "locked" || !onRanksChange || undefined} title={node.name}
            aria-label={locale === "ru" ? `${node.name}, ${rank} из ${max}` : `${node.name}, ${rank} of ${max}`}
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
