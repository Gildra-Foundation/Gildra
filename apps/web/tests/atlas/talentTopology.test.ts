import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveTalentIcon, UNVERIFIED_ICON } from "../../lib/talentIcons.ts";
import { loadoutNodes, placeTrees, rawNodes, type Topology } from "../../lib/talentTopology.ts";
import type { TalentChoice } from "../../lib/talentCalculatorTypes.ts";

const raw = (id: number, posX: number, posY: number, extra = {}) => ({ id, posX, posY, type: "single", entries: [{ id: id * 10 }], ...extra });
const choice = (externalId: number): TalentChoice => ({ externalId, name: "", description: "", iconSource: "fallback", maxRanks: 1, talentType: "passive" });
const topology = {
  nodes: { class: rawNodes([raw(1, 100, 100, { next: [2, 9] }), raw(2, 300, 300, { prev: [1], maxRanks: 2 }), raw(3, 0, 0), null, { id: "x" }]), hero: rawNodes([raw(5, 1, 1, { subTreeId: 60 }), raw(6, 1, 1, { subTreeId: 61 })]), spec: [] },
  heroSubtreeId: 60,
} as unknown as Topology;
const choices = { class: new Map([1, 2, 3].map((id) => [id, [choice(id * 10)]])), hero: new Map([5, 6].map((id) => [id, [choice(id * 10)]])), spec: new Map() };

test("only nodes with a place and a talent are drawn, and links lead to drawn nodes", () => {
  const trees = placeTrees(topology, choices);
  assert.deepEqual(trees.class.nodes.map(({ id, x, y, row }) => [id, x, y, row]), [["class-1", 9, 4, 0], ["class-2", 91, 96, 1]]);
  assert.deepEqual(trees.class.nodes[0].nextNodeIds, [2]);
  assert.equal(trees.class.totalRanks, 3);
  assert.deepEqual(trees.hero.nodes.map((node) => node.id), ["hero-5"]);
});

test("the in-game string counts every node, drawn or not", () => {
  assert.deepEqual(loadoutNodes(topology).map((node) => node.nodeId), [1, 2, 3, 5, 6]);
});

test("a talent's picture: the file id, the known address, the icon's name, the neutral glyph", () => {
  assert.match(resolveTalentIcon("Spell_Frostfire_Orb", ["https://a/b.jpg"]).iconUrl, /429384\.jpg$/);
  assert.equal(resolveTalentIcon("other", [undefined, "https://a/b.jpg"], "other").iconUrl, "https://a/b.jpg");
  assert.match(resolveTalentIcon("other", [undefined], "other").iconUrl, /other\.jpg$/);
  assert.deepEqual(resolveTalentIcon("other", [undefined]), { iconUrl: UNVERIFIED_ICON, iconSource: "fallback", iconFallback: true });
});

test("shared hero trees apply only prerequisites belonging to the current specialization", () => {
  // Elune's Chosen: Moon Guardian and Atmospheric Exposure require Guardian
  // nodes in the class-wide order. Sunfury has the equivalent Arcane/Fire split.
  for (const [heroId, requiredId] of [[94598, 82145], [94607, 92587], [94643, 102449]]) {
    const hero = rawNodes([raw(heroId, 20, 20, { subTreeId: 60, requiresNode: requiredId })]);
    const tree = { ...topology, fullNodeOrder: [heroId, requiredId], nodes: { class: [], spec: [], hero } };
    const catalog = { ...choices, hero: new Map([[heroId, [choice(heroId)]]]) };
    assert.deepEqual(placeTrees(tree, catalog).hero.nodes[0].requiresNodeIds, []);
    const spec = rawNodes([raw(requiredId, 20, 20)]);
    assert.deepEqual(placeTrees({ ...tree, nodes: { ...tree.nodes, spec } }, catalog).hero.nodes[0].requiresNodeIds, [requiredId]);
    assert.deepEqual(placeTrees({ ...tree, fullNodeOrder: [] }, catalog).hero.nodes[0].requiresNodeIds, [requiredId]);
  }
});

test("Archon uses the current node's spell, keeping the tree entry and icon for both languages", async () => {
  const { treeChoice } = await import("../../lib/talentTreeChoice.ts");
  const spec = { specName: "Тьма", classSpecNames: ["Тьма", "Свет", "Послушание"] };
  for (const [id, spellId, name, ru, icon] of [
    [117280, 453917, "Perfected Form", "Идеальный облик", "inv_ability_holyfire_buff"],
    [136035, 1272320, "Focused Outburst", "Концентрированный выброс", "ability_priest_spiritoftheredeemer"],
    [117305, 449806, "Divine Halo", "Божественное сияние", "inv_ability_holyfire_nova"],
  ] as const) {
    for (const lang of ["en", "ru"] as const) {
      const expected = lang === "en" ? name : ru;
      const spells = new Map([
        [id, { name: lang === "en" ? "Improved Execute" : "Улучшенная казнь", description: "Rage" }],
        [spellId, { name: expected, description: expected }],
      ]);
      const choice = treeChoice({ id, spellId, name, icon, maxRanks: 1, index: 0, type: "passive" }, lang, spec, spells);
      assert.equal(choice.name, expected);
      assert.equal(choice.description, expected);
      assert.ok(choice.iconUrl?.endsWith(`/${icon}.jpg`));
      assert.equal(choice.externalId, id);
      assert.equal(choice.spellId, spellId);
    }
  }
});
