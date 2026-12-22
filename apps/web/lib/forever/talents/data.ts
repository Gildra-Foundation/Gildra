import raw from "@/data/wow/forever/talents/trees.json";
import { withRussianName } from "@/data/wow/forever/classes/names";
import type { TalentDataset } from "./types";

const dataset: TalentDataset = raw;
export const foreverTalents: TalentDataset = {
  ...dataset,
  classes: dataset.classes.map(cls => ({ ...cls, trees: cls.trees.map(tree => ({ ...tree, nodes: tree.nodes.map(withRussianName) })) })),
};
export const talentClass = (slug: string) => foreverTalents.classes.find(cls => cls.slug === slug);
