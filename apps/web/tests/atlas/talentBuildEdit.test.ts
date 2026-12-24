import assert from "node:assert/strict";
import { test } from "node:test";
import { editSummary, nodeLock, talentChangeSet, withEditedRank, withNextChoice, type BuildEdit } from "../../components/wow/shared/talentBuildEdit.ts";
import type { TalentCalculatorData, TalentNode } from "../../lib/talentCalculatorTypes.ts";

function node(nodeId: number, extra: Partial<TalentNode> = {}): TalentNode {
  const choices = extra.choices ?? [{ externalId: nodeId * 10, name: `T${nodeId}`, description: "", iconSource: "fallback" as const, maxRanks: 1, talentType: "passive" as const }];
  return { id: `class-${nodeId}`, nodeId, x: 0, y: 0, row: 0, column: 0, maxRanks: 1, talentType: "passive", nodeType: "single", prevNodeIds: [], nextNodeIds: [], requiresNodeIds: [], entryNode: false, freeNode: false, ...extra, choices };
}
const option = (externalId: number, name: string) => ({ externalId, name, description: "", iconSource: "fallback" as const, maxRanks: 1, talentType: "choice" as const });
const [root, middle, last, choice] = [node(1), node(2, { prevNodeIds: [1] }), node(3, { prevNodeIds: [2], requiredPoints: 2 }), node(4, { nodeType: "choice", choices: [option(41, "Left"), option(42, "Right")] })];
const tree = (kind: "class" | "hero" | "spec", nodes: TalentNode[]) => ({ kind, nodes, totalRanks: 0, sourceNodeCount: 0, sourceEdgeCount: 0 });
const data = { trees: { class: tree("class", [root, middle, last, choice]), hero: tree("hero", []), spec: tree("spec", []) }, loadoutNodes: [], pvpTalents: [] } as unknown as TalentCalculatorData;
const edit = (ranks: Array<[string, number]>, choices: Array<[string, number]> = []): BuildEdit => ({ ranks: new Map(ranks), choices: new Map(choices), automatic: new Map() });

test("a talent waits for the one above it and for the points of its tree", () => {
  assert.equal(nodeLock(data, new Map(), root, "en"), "");
  assert.equal(nodeLock(data, new Map(), middle, "en"), "Select a linked talent above first");
  assert.equal(nodeLock(data, new Map([["class-2", 1]]), last, "en"), "Spend 1 more points in this tree");
  assert.deepEqual(withEditedRank(data, edit([]), edit([]), middle, 1, "en"), { notice: "Select a linked talent above first" });
});

test("adding a rank says nothing about removed ones", () => {
  assert.deepEqual([withEditedRank(data, edit([]), edit([]), root, 1, "en")].map(({ edit: next, notice }) => [next?.ranks.get("class-1"), notice]), [[1, ""]]);
});

test("taking a talent away takes what hangs on it, and the list tells the two apart", () => {
  const baseline = edit([["class-1", 1], ["class-2", 1], ["class-3", 1]]);
  const { edit: next, notice } = withEditedRank(data, baseline, baseline, root, 0, "en");
  assert.equal(next?.ranks.size, 0);
  assert.equal(notice, "Dependent ranks removed: 2");
  assert.deepEqual(talentChangeSet(data, baseline, next!, "en").map(({ id, kind }) => [id, kind]), [["class-1", "removed"], ["class-2-automatic", "automatic"], ["class-3-automatic", "automatic"]]);
  const back = withEditedRank(data, baseline, next!, root, 1, "en").edit!;
  assert.deepEqual([...back.automatic.keys()], ["class-2", "class-3"]);
  assert.equal(baseline.ranks.size, 3);
});

test("a choice talent opens on its first option and goes round", () => {
  const taken = withEditedRank(data, edit([]), edit([]), choice, 1, "en").edit!;
  assert.equal(taken.choices.get("class-4"), 41);
  const switched = withNextChoice(taken, choice);
  assert.equal(switched.choices.get("class-4"), 42);
  assert.equal(withNextChoice(switched, choice).choices.get("class-4"), 41);
  assert.deepEqual(editSummary(taken, switched), { addedRanks: 0, removedRanks: 0, editDistance: 1 });
  assert.deepEqual(talentChangeSet(data, taken, switched, "en").map(({ name, kind }) => [name, kind]), [["Right", "choice"]]);
});
