import { matchesSearch } from "../foreverFilters";

export type RaidSearchFields = {
  name: { en: string; ru: string };
  note: string;
  item?: number;
  spell?: number;
  aura?: number;
  npc?: number;
  encounter?: number;
};

// Alternative encounter names in the sources linked in encounterSources.md.
const aliases: Readonly<Record<number, string>> = {
  3491: "Deepscar Matriarch",
  3490: "Sonya Darkhollow Umbrinoth Умбринот",
  3337: "Bandalar, Summit Guardian",
  3342: "Elder Minderei",
  3348: "Nythus the Dreadbound",
  3340: "Sylvesteris Dusksong",
};

export function matchesRaidSearch(query: string, row: RaidSearchFields) {
  const id = /^#?(\d+)$/.exec(query.trim());
  if (id) return [row.item, row.spell, row.aura, row.npc, row.encounter].includes(Number(id[1]));
  const alias = row.encounter ? aliases[row.encounter] : undefined;
  return matchesSearch(query, [row.name.en, row.name.ru, alias ?? "", row.item ? row.note : ""]);
}
