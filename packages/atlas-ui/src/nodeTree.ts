import type { ReactNode } from "react";

export type AtlasTreeNode = {
  id: string;
  name: string;
  /** Place on the tree, in per cent of its width and height. */
  x: number;
  y: number;
  /** Any drawing; `image` is used instead when both are given. */
  icon?: ReactNode;
  /** Address of a square picture. */
  image?: string;
  /** Ranks to take, 1 by default. */
  maxRank?: number;
  /** Open as soon as one of these is full; without them the node is open from the start. */
  after?: readonly string[];
  shape?: "square" | "round";
};
/** Ranks taken, by the id of the node; a node that is not here has none. */
export type AtlasTreeRanks = Readonly<Record<string, number>>;

export const rankOf = (ranks: AtlasTreeRanks, id: string) => ranks[id] ?? 0;
export const maxRankOf = (node: AtlasTreeNode) => node.maxRank ?? 1;
export const isFull = (node: AtlasTreeNode, ranks: AtlasTreeRanks) => rankOf(ranks, node.id) >= maxRankOf(node);
/** Whether a rank can go into the node: it starts the tree, or one of the nodes before it is full. */
export const isOpen = (node: AtlasTreeNode, nodes: readonly AtlasTreeNode[], ranks: AtlasTreeRanks) =>
  !node.after?.length || nodes.some((other) => node.after!.includes(other.id) && isFull(other, ranks));
export const spentRanks = (nodes: readonly AtlasTreeNode[], ranks: AtlasTreeRanks) => nodes.reduce((sum, node) => sum + rankOf(ranks, node.id), 0);

/** Whether the build still holds: full nodes lead from the start of the tree to every chosen one. */
export function atlasTreeHolds(nodes: readonly AtlasTreeNode[], ranks: AtlasTreeRanks) {
  const waiting = new Set(nodes.filter((node) => rankOf(ranks, node.id)));
  const full = new Set<string>();
  // Walked from the start, so nodes that open each other cannot hold one another in the air.
  for (let found = true; found;) {
    found = false;
    for (const node of waiting) {
      if (node.after?.length && !node.after.some((id) => full.has(id))) continue;
      waiting.delete(node);
      if (isFull(node, ranks)) full.add(node.id);
      found = true;
    }
  }
  return !waiting.size;
}

/** The ranks after one more or one less in a node; null when the tree does not allow it. */
export function stepRank(nodes: readonly AtlasTreeNode[], ranks: AtlasTreeRanks, node: AtlasTreeNode, step: 1 | -1, points = Infinity): AtlasTreeRanks | null {
  const rank = rankOf(ranks, node.id) + step;
  if (rank < 0 || rank > maxRankOf(node)) return null;
  if (step === 1 && (!isOpen(node, nodes, ranks) || spentRanks(nodes, ranks) >= points)) return null;
  const next = { ...ranks, [node.id]: rank };
  if (!rank) delete next[node.id];
  return step === 1 || atlasTreeHolds(nodes, next) ? next : null;
}

const ways: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** The node an arrow key leads to: the nearest one on that side, a step aside counting double. */
export function nodeTowards(nodes: readonly AtlasTreeNode[], from: AtlasTreeNode, key: string): AtlasTreeNode | null {
  const way = ways[key];
  if (!way) return null;
  const ahead = (node: AtlasTreeNode) => (node.x - from.x) * way[0] + (node.y - from.y) * way[1];
  const far = (node: AtlasTreeNode) => ahead(node) + 2 * Math.abs((node.x - from.x) * way[1] + (node.y - from.y) * way[0]);
  return nodes.filter((node) => ahead(node) > 1).sort((a, b) => far(a) - far(b))[0] ?? null;
}
