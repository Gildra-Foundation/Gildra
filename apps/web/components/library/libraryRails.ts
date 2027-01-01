import { FACET_LABELS } from "@/components/database/databaseCopy";
import type { CatalogCategory } from "@/lib/api/client";
import type { Lang } from "@/lib/i18n-paths";
import { LIBRARY_INTERNAL_NAME } from "@/lib/library/internalName";

/** One filter (a select) of a dataset page: categories of the dataset's record type picked by a rule. */
export type LibraryRail = { id: string; label: string; categories: CatalogCategory[] };

type RailRule = { id: string; label: Record<Lang, string>; pick: (category: CatalogCategory) => boolean; limit?: number };

const slot = (category: CatalogCategory) => category.facet === "equipment_slot";
// Item classes the client still marks obsolete or that duplicate another class are not offered as filters.
const usefulItemClass = (category: CatalogCategory) => category.facet === "item_class" && category.count >= 50
  && !/obsolete|^item-types\/(armor|weapon|tradeskill|jewelry)/.test(category.path);

const RULES: Record<string, RailRule[]> = {
  items: [
    { id: "slot", label: { ru: "Слот", en: "Slot" }, pick: slot },
    { id: "class", label: { ru: "Класс предмета", en: "Item class" }, pick: usefulItemClass },
  ],
  armor: [
    { id: "armor", label: { ru: "Тип брони", en: "Armor type" }, pick: (category) => category.facet === "armor_type" },
    { id: "slot", label: { ru: "Слот", en: "Slot" }, pick: (category) => slot(category) && category.parentPath === "equipment/slots" },
  ],
  weapons: [{ id: "weapon", label: { ru: "Тип оружия", en: "Weapon type" }, pick: (category) => category.facet === "weapon_type" }],
  gems: [{ id: "gem", label: { ru: "Цвет и характеристика", en: "Colour and stat" }, pick: (category) => category.parentPath === "item-types/gem" }],
  consumables: [{ id: "consumable", label: { ru: "Вид", en: "Kind" }, pick: (category) => category.parentPath === "item-types/consumable" }],
  "trade-goods": [{ id: "trade", label: { ru: "Вид", en: "Kind" }, pick: (category) => category.parentPath === "item-types/trade-goods" }],
  // The game's own achievement categories (General, Quests, Dungeons & Raids and their parts).
  achievements: [{ id: "category", label: { ru: "Категория", en: "Category" }, pick: (category) => category.facet === "category" && category.type === "achievement", limit: 400 }],
};

/**
 * The categories of a record type count every record of the type. A dataset that is a part of the
 * items (gems, consumables, armor…) is filtered only by its own rails: a gem has no slot or armor
 * type, and those filters would answer with an empty list.
 */
export function offersTypeFacets(dataset: { slug: string; entityType: string }) {
  return dataset.entityType !== "item" || dataset.slug === "items";
}

/** Filters of a dataset page, largest categories first; a filter with one choice is left out. */
export function libraryRails(slug: string, categories: CatalogCategory[], lang: Lang): LibraryRail[] {
  return (RULES[slug] ?? []).map((rule) => ({
    id: rule.id,
    label: rule.label[lang],
    categories: categories.filter((category) => category.count > 0 && rule.pick(category) && !LIBRARY_INTERNAL_NAME.test(category.name))
      .sort((a, b) => b.count - a.count || a.sortOrder - b.sortOrder).slice(0, rule.limit ?? 80),
  })).filter((rail) => rail.categories.length > 1);
}

const FACET_ORDER = ["class", "specialization", "race", "profession", "equipment_slot", "armor_type", "weapon_type", "item_class"];

function groupFacets(categories: CatalogCategory[]) {
  const grouped = new Map<string, CatalogCategory[]>();
  for (const category of categories) {
    if (category.path === "professions/hungry-tortollan") continue;
    if (!FACET_LABELS[category.facet] || category.count <= 0) continue;
    const entries = grouped.get(category.facet) ?? [];
    entries.push(category);
    grouped.set(category.facet, entries);
  }
  const byPath = new Map(categories.map((category) => [category.path, category]));
  for (const [facet, entries] of grouped) {
    entries.sort((a, b) => b.count - a.count || a.sortOrder - b.sortOrder);
    // Specializations share names across classes (Holy, Frost, Restoration): the class tells them apart.
    const names = Map.groupBy(entries, (entry) => entry.name);
    grouped.set(facet, entries.map((entry) => {
      const parent = entry.parentPath ? byPath.get(entry.parentPath)?.name : undefined;
      return (names.get(entry.name)?.length ?? 0) > 1 && parent ? { ...entry, name: `${entry.name} · ${parent}` } : entry;
    }));
  }
  return Array.from(grouped.entries()).sort(([left], [right]) => FACET_ORDER.indexOf(left) - FACET_ORDER.indexOf(right));
}

/** The exact same choices validate incoming URLs and populate the form. */
export function libraryFilters(dataset: { slug: string; entityType: string }, categories: CatalogCategory[], lang: Lang): LibraryRail[] {
  const rails = libraryRails(dataset.slug, categories, lang);
  if (!offersTypeFacets(dataset)) return rails;
  const used = new Set(rails.flatMap((rail) => rail.categories.map((category) => category.facet)));
  const other = groupFacets(categories).filter(([facet, entries]) => entries.length > 1 && !used.has(facet))
    .map(([facet, entries]) => ({ id: facet, label: FACET_LABELS[facet][lang === "ru" ? 1 : 0], categories: entries }));
  return [...rails, ...other];
}

/** A single-select can carry only one path. Ignore hidden choices, including stale paths from another edition. */
export function selectedLibraryFacets(paths: string[], filters: LibraryRail[]) {
  const choices = new Map(filters.flatMap((filter) => filter.categories.map(({ path }) => [path, filter] as const)));
  const used = new Set<LibraryRail>();
  return paths.filter(path => {
    const filter = choices.get(path);
    if (!filter || used.has(filter)) return false;
    used.add(filter);
    return true;
  });
}
