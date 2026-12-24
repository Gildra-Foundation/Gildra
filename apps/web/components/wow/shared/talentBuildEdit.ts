import { talentText, type TalentLang } from "@/components/talents/talentLocale";
import type { TalentCalculatorData, TalentKind, TalentNode } from "@/lib/talentCalculatorTypes";
import { countRanks, freeTalentRanks, kindOfNode, TALENT_KINDS, type ChoiceMap, type RankMap } from "@/lib/talentLoadoutState";
import { decodeWoWTalentLoadout, encodeWoWTalentLoadout, FURY_REFERENCE_LOADOUT, talentPointBudgets } from "@/lib/wowTalentLoadout";
import { talentBuildCalculatorCopy as copy } from "./talentBuildCalculatorCopy";

/** What a player changes in the build of a character. `automatic`: ranks the tree took away, not the player. */
export type BuildEdit = { ranks: RankMap; choices: ChoiceMap; automatic: Map<string, number> };
export type TalentChange = { id: string; name: string; iconUrl: string; ranks: number; kind: "added" | "removed" | "automatic" | "choice" };

export function editOfLoadout(data: TalentCalculatorData, loadout: string): BuildEdit | null {
  const decoded = decodeWoWTalentLoadout(data, loadout);
  return decoded && { ranks: new Map(decoded.ranks), choices: new Map(decoded.choices), automatic: new Map() };
}

/** The build the edit starts from; without one only the sample character gets a reference build. */
export function startingEdit(data: TalentCalculatorData, loadout: string | undefined, allowReference: boolean): BuildEdit | null {
  const own = editOfLoadout(data, loadout ?? "");
  if (own || !allowReference) return own;
  return (data.specId === 72 ? editOfLoadout(data, FURY_REFERENCE_LOADOUT) : null)
    ?? { ranks: freeTalentRanks(data), choices: new Map(), automatic: new Map() };
}

export const spentIn = (data: TalentCalculatorData, ranks: RankMap, kind: TalentKind) => countRanks(ranks, kind, data.trees[kind].nodes);

/** Why a node cannot take a rank; empty when it can. The game's own build may hold more than the public calculator allows. */
export function nodeLock(data: TalentCalculatorData, ranks: RankMap, node: TalentNode, lang: TalentLang) {
  if (node.freeNode) return "";
  const kind = kindOfNode(node.id);
  const missing = (node.requiredPoints ?? 0) - Math.max(0, spentIn(data, ranks, kind) - (ranks.get(node.id) ?? 0));
  if (node.requiredPoints && missing > 0) return copy[lang].spendMore(missing);
  const needed = node.requiresNodeIds.length ? node.requiresNodeIds : node.prevNodeIds;
  const linked = data.trees[kind].nodes.some((parent) => needed.includes(parent.nodeId) && (ranks.get(parent.id) ?? 0) > 0);
  return needed.length && !linked ? copy[lang].linkedAbove : "";
}

/** Takes away the ranks whose node lost its requirement, until the trees are stable. */
function withoutLocked(data: TalentCalculatorData, ranks: RankMap) {
  const kept = new Map(ranks);
  let changed = true;
  while (changed) {
    changed = false;
    for (const node of TALENT_KINDS.flatMap((kind) => data.trees[kind].nodes)) {
      if ((kept.get(node.id) ?? 0) > 0 && nodeLock(data, kept, node, "en")) { kept.delete(node.id); changed = true; }
    }
  }
  return kept;
}

const total = (ranks: RankMap) => [...ranks.values()].reduce((sum, rank) => sum + rank, 0);

/** One node set to `nextRank`: the new build and the words to say about it, or only why it cannot be done. */
export function withEditedRank(data: TalentCalculatorData, baseline: BuildEdit, edit: BuildEdit, node: TalentNode, nextRank: number, lang: TalentLang): { edit?: BuildEdit; notice: string } {
  const kind = kindOfNode(node.id);
  const current = edit.ranks.get(node.id) ?? 0;
  const rank = Math.max(0, Math.min(node.maxRanks, nextRank));
  if (rank > current) {
    const lock = nodeLock(data, edit.ranks, node, lang);
    if (lock) return { notice: lock };
    if (spentIn(data, edit.ranks, kind) + rank - current > talentPointBudgets(data)[kind]) return { notice: talentText(lang, "Свободных очков не хватает. Сначала уберите очко из другого таланта.") };
  }
  const asked = new Map(edit.ranks);
  if (rank) asked.set(node.id, rank); else asked.delete(node.id);
  const ranks = rank ? asked : withoutLocked(data, asked);
  const choices = new Map([...edit.choices].filter(([id]) => ranks.has(id)));
  if (rank && node.nodeType === "choice" && !choices.has(node.id) && node.choices[0]) choices.set(node.id, node.choices[0].externalId);

  const automatic = new Map(edit.automatic);
  automatic.delete(node.id);
  for (const [id, before] of asked) {
    const taken = before - (ranks.get(id) ?? 0);
    if (taken > 0) automatic.set(id, (automatic.get(id) ?? 0) + taken);
  }
  for (const id of automatic.keys()) if ((ranks.get(id) ?? 0) >= (baseline.ranks.get(id) ?? 0)) automatic.delete(id);

  const dependents = total(asked) - total(ranks);
  return { edit: { ranks, choices, automatic }, notice: dependents > 0 ? `${talentText(lang, "Дерево сняло зависимые ранги: ")}${dependents}` : "" };
}

/** The next option of a taken choice node. */
export function withNextChoice(edit: BuildEdit, node: TalentNode): BuildEdit {
  const index = Math.max(0, node.choices.findIndex((choice) => choice.externalId === edit.choices.get(node.id)));
  return { ...edit, choices: new Map(edit.choices).set(node.id, node.choices[(index + 1) % node.choices.length].externalId) };
}

export function editSummary(baseline: BuildEdit, edit: BuildEdit) {
  const rankIds = new Set([...baseline.ranks.keys(), ...edit.ranks.keys()]);
  const choiceIds = new Set([...baseline.choices.keys(), ...edit.choices.keys()]);
  let addedRanks = 0;
  let removedRanks = 0;
  for (const id of rankIds) {
    const change = (edit.ranks.get(id) ?? 0) - (baseline.ranks.get(id) ?? 0);
    if (change > 0) addedRanks += change;
    if (change < 0) removedRanks -= change;
  }
  const choiceChanges = [...choiceIds].filter((id) => baseline.choices.get(id) !== edit.choices.get(id)).length;
  return { addedRanks, removedRanks, editDistance: addedRanks + removedRanks + choiceChanges };
}

/** Both builds as in-game strings and how far apart they are. An untouched build keeps the string it came with. */
export function compareBuilds(data: TalentCalculatorData, baseline: BuildEdit, edit: BuildEdit, loadout: string | undefined) {
  const edits = editSummary(baseline, edit);
  const own = loadout || encodeWoWTalentLoadout(data, baseline.ranks, baseline.choices);
  return { ...edits, baseline: own, candidate: edits.editDistance || !loadout ? encodeWoWTalentLoadout(data, edit.ranks, edit.choices) : loadout };
}
export type BuildComparison = ReturnType<typeof compareBuilds>;

export function talentChangeSet(data: TalentCalculatorData, baseline: BuildEdit, edit: BuildEdit, lang: TalentLang): TalentChange[] {
  const nodes = Object.values(data.trees).flatMap((tree) => tree.nodes);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const changes: TalentChange[] = [];
  for (const id of new Set([...baseline.ranks.keys(), ...edit.ranks.keys()])) {
    const node = byId.get(id);
    if (!node) continue;
    const before = baseline.ranks.get(id) ?? 0;
    const after = edit.ranks.get(id) ?? 0;
    const difference = after - before;
    if (!difference) continue;
    const choiceId = difference > 0 ? edit.choices.get(id) : baseline.choices.get(id);
    const choice = node.choices.find((entry) => entry.externalId === choiceId) ?? node.choices[0];
    const automatic = difference < 0 ? Math.min(-difference, edit.automatic.get(id) ?? 0) : 0;
    if (difference < 0 && automatic) changes.push({ id: `${id}-automatic`, name: choice?.name ?? talentText(lang, "Неизвестный талант"), iconUrl: choice?.iconUrl ?? "", ranks: automatic, kind: "automatic" });
    const manualRanks = difference < 0 ? -difference - automatic : difference;
    if (manualRanks > 0) changes.push({ id, name: choice?.name ?? talentText(lang, "Неизвестный талант"), iconUrl: choice?.iconUrl ?? "", ranks: manualRanks, kind: difference > 0 ? "added" : "removed" });
  }
  for (const id of new Set([...baseline.choices.keys(), ...edit.choices.keys()])) {
    if ((baseline.ranks.get(id) ?? 0) <= 0 || (edit.ranks.get(id) ?? 0) <= 0 || baseline.choices.get(id) === edit.choices.get(id)) continue;
    const node = byId.get(id);
    const after = node?.choices.find((entry) => entry.externalId === edit.choices.get(id));
    if (after) changes.push({ id: `${id}-choice`, name: after.name, iconUrl: after.iconUrl ?? "", ranks: 1, kind: "choice" });
  }
  return changes;
}
