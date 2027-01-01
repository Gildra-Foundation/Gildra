import raw from "@/data/wow/forever/talents/trees.json";
import { withRussianName } from "@/data/wow/forever/classes/names";
import type { TalentDataset } from "./types";

const dataset: TalentDataset = raw;
export const foreverTalents: TalentDataset = {
  ...dataset,
  classes: dataset.classes.map(cls => ({ ...cls, trees: cls.trees.map(tree => ({ ...tree, nodes: tree.nodes.map(withRussianName) })) })),
};
export const talentClass = (slug: string) => foreverTalents.classes.find(cls => cls.slug === slug);

// A multi-rank talent uses one spell record for all of its effects in Forever.
const rankedSpells = new Map(foreverTalents.classes.flatMap(cls => cls.trees.flatMap(tree =>
  tree.nodes.filter(node => node.maxRanks > 1).map(node => [node.spellId, node.descriptions] as const)
)));
export const talentRanks = (spellId: number) => rankedSpells.get(spellId);
