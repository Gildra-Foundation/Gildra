import { indexedSearch, searchText } from "../foreverFilters";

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

function createRaidSearch() {
  const match = indexedSearch<RaidSearchFields>(row => {
    const alias = row.encounter ? aliases[row.encounter] : undefined;
    return [row.name.en, row.name.ru, alias ?? "", row.item ? row.note : ""];
  });
  return (query: string) => {
    const id = /^#?(\d+)$/.exec(query.trim());
    if (id) {
      const value = Number(id[1]);
      return (row: RaidSearchFields) => [row.item, row.spell, row.aura, row.npc, row.encounter].includes(value);
    }
    const terms = searchText(query).split(/\s+/).filter(Boolean);
    if (!terms.length && query.trim()) return () => false;
    return (row: RaidSearchFields) => match(row, terms);
  };
}

export const raidSearch = createRaidSearch();

export function matchesRaidSearch(query: string, row: RaidSearchFields) {
  return raidSearch(query)(row);
}
