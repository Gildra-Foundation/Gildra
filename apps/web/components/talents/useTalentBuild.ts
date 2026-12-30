"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { TalentCalculatorData, TalentKind, TalentNode } from "@/lib/talentCalculatorTypes";
import { countRanksByTree, createTalentNodeCatalog, encodeLoadout, kindOfNode, TALENT_KINDS, withNodeRank, type Loadout } from "@/lib/talentLoadoutState";
import { talentPointBudgets } from "@/lib/wowTalentLoadout";
import type { TalentCalculatorCopy } from "./talentCalculatorCopy";

/** The part of a build one tree reads; keeps its identity while other trees change, so that tree skips rendering. */
function useSlice(source: Map<string, number>, keys: Set<string>) {
  let signature = "";
  for (const id of keys) { const value = source.get(id); if (value !== undefined) signature += `${id}:${value};`; }
  return useMemo(() => new Map(signature.split(";").filter(Boolean).map((entry) => {
    const separator = entry.lastIndexOf(":");
    return [entry.slice(0, separator), Number(entry.slice(separator + 1))] as const;
  })), [signature]);
}

/** The build on screen: its points, what one step does to it, and the build a reset or a load replaced. */
export function useTalentBuild(data: TalentCalculatorData, initial: () => Loadout, copy: TalentCalculatorCopy, notify: (message: string) => void) {
  const [loadout, setLoadout] = useState(initial);
  const [replaced, setReplaced] = useState<{ loadout: Loadout; restore: () => void } | null>(null);
  const budgets = useMemo(() => talentPointBudgets(data), [data]);
  const catalog = useMemo(() => createTalentNodeCatalog(data), [data]);
  const spent = useMemo(() => countRanksByTree(loadout.ranks, data), [data, loadout.ranks]);

  // The latest build for the stable tree handlers (they never change identity, so trees skip re-rendering).
  const live = useRef({ data, loadout, budgets, catalog, copy });
  useLayoutEffect(() => { live.current = { data, loadout, budgets, catalog, copy }; });

  // A tree also reads the ranks of the nodes in other trees its own nodes wait for.
  const keys = useMemo(() => {
    const own = (kind: TalentKind) => data.trees[kind].nodes;
    const choices = (kind: TalentKind) => new Set(own(kind).map((node) => node.id));
    const ranks = (kind: TalentKind) => new Set([...choices(kind), ...own(kind).flatMap((node) => node.requiresNodeIds.flatMap((id) => (catalog.get(id) ?? []).map((needed) => needed.id)))]);
    const perTree = (read: (kind: TalentKind) => Set<string>) => ({ class: read("class"), hero: read("hero"), spec: read("spec") });
    return { ranks: perTree(ranks), choices: perTree(choices) };
  }, [catalog, data]);
  const ranks = { class: useSlice(loadout.ranks, keys.ranks.class), hero: useSlice(loadout.ranks, keys.ranks.hero), spec: useSlice(loadout.ranks, keys.ranks.spec) };
  const choices = { class: useSlice(loadout.choices, keys.choices.class), hero: useSlice(loadout.choices, keys.choices.hero), spec: useSlice(loadout.choices, keys.choices.spec) };

  /** Sets one node to `nextRank` (and optionally its choice); whether the build changed. */
  const setNodeRank = useCallback((node: TalentNode, nextRank: number, choiceId?: number, quiet = false) => {
    const now = live.current;
    const step = withNodeRank(now.data, now.loadout, node, nextRank, choiceId, now.budgets, now.catalog);
    if (!step) return false;
    if (step === "full") {
      if (!quiet) notify(now.copy.treeFull(now.budgets[kindOfNode(node.id)]));
      return false;
    }
    live.current = { ...now, loadout: step.loadout };
    setReplaced(null);
    setLoadout(step.loadout);
    if (step.dropped) notify(now.copy.dependentsRemoved(step.dropped));
    return true;
  }, [notify]);

  const cycleNodeChoice = useCallback((node: TalentNode, direction: 1 | -1) => {
    const { ranks: taken, choices: chosen } = live.current.loadout;
    const rank = taken.get(node.id) ?? 0;
    if (node.nodeType !== "choice" || node.choices.length < 2 || !rank) return false;
    const index = Math.max(0, node.choices.findIndex((choice) => choice.externalId === chosen.get(node.id)));
    return setNodeRank(node, rank, node.choices[(index + direction + node.choices.length) % node.choices.length].externalId);
  }, [setNodeRank]);

  const rankOf = useCallback((node: TalentNode) => live.current.loadout.ranks.get(node.id) ?? 0, []);

  const setPvp = (slot: number, talentId: number | null) => {
    setReplaced(null);
    setLoadout((now) => ({ ...now, pvp: now.pvp.map((id, index) => index === slot ? talentId : id) }));
  };

  return {
    loadout, budgets, catalog, spent, ranks, choices, setNodeRank, cycleNodeChoice, rankOf, setPvp,
    complete: TALENT_KINDS.every((kind) => spent[kind] === budgets[kind]),
    /** Another whole build, with a way back to this one. */
    replace: (next: Loadout, restore: () => void) => { setReplaced({ loadout, restore }); setLoadout(next); },
    undo: replaced ? () => { setLoadout(replaced.loadout); replaced.restore(); setReplaced(null); } : null,
    /** The build of the address or the one opened last: no way back, and the same build changes nothing. */
    open: useCallback((next: Loadout) => {
      setReplaced(null);
      setLoadout((now) => signatureOf(now) === signatureOf(next) ? now : next);
    }, []),
  };
}

export const signatureOf = (loadout: Loadout) => encodeLoadout(loadout.ranks, loadout.choices, loadout.pvp);
