import type { GuideHit, ItemHit } from "./guide.types";

/** Normalize apostrophes and accents for RU names and English aliases alike. */
export function searchText(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().replace(/ё/g, "е").replace(/[’‘']/g, "").trim();
}
export function matchesSearch(query: string, values: string[]) {
  const haystack = searchText(values.join(" "));
  return searchText(query).split(/\s+/).every(word => haystack.includes(word));
}
/** Empty clears the filter. Invalid edits must not replace the active level. */
export function validDungeonLevel(value: string) {
  return value === "" || (/^\d{1,2}$/.test(value) && Number(value) >= 1 && Number(value) <= 60);
}

export function matchesLevel(level: string, min: number, max: number) {
  return level === "" || (Number(level) >= min && Number(level) <= max);
}

// Only standalone IDs opt into exact lookup. Keep mixed text and ID searches token-based.
export function lootQueryId(query: string) {
  return /^#?(\d+)$/.exec(query.trim())?.[1];
}

export function matchesLoot(query: string, item: { id: number; name: { en: string; ru: string } }) {
  const id = lootQueryId(query);
  if (id) return id === String(item.id);
  return matchesSearch(query, [item.name.en, item.name.ru, String(item.id)]);
}

// Rows belong to an immutable catalogue. Keep normalized names only for rows
// actually searched, and release them when React replaces the catalogue.
export function indexedSearch<T extends object>(fields: (row: T) => string[]) {
  const names = new WeakMap<T, string>();
  return (row: T, terms: string[]) => {
    if (!terms.length) return true;
    let name = names.get(row);
    if (name === undefined) {
      name = searchText(fields(row).join(" "));
      names.set(row, name);
    }
    return terms.every(term => name.includes(term));
  };
}

export function createDungeonSearch() {
  const direct = indexedSearch<string[]>(values => values);
  const hit = indexedSearch<GuideHit>(([name, alias]) => [name, alias]);
  const item = indexedSearch<ItemHit>(([id, name, alias, source, label]) => [name, alias, String(id), label, source]);
  return (query: string) => {
    const terms = searchText(query).split(/\s+/).filter(Boolean);
    const remaining = new WeakMap<string[], string[]>();
    // A term may match the dungeon itself or the particular boss or drop.
    function missing({ search }: { search: string[] }) {
      let words = remaining.get(search);
      if (!words) {
        words = terms.filter(word => !direct(search, [word]));
        remaining.set(search, words);
      }
      return words;
    }
    return {
      direct: (d: { search: string[] }) => !missing(d).length,
      hit: (d: { search: string[] }, row: GuideHit) => hit(row, missing(d)),
      item: (d: { search: string[] }, row: ItemHit) => item(row, missing(d)),
    };
  };
}
