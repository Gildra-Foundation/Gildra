import 'server-only';
import { filterNumber } from '../filterNumber';
import snapshot from '@/data/wow/forever/professions/catalog.json';
type LocaleText = { en: string; ru: string };
export type Recipe = {
  id: number; icon: number; name: LocaleText; requiredSkill: number | null; yellow: number | null; grey: number | null;
  reagents: { id: number; quantity: number }[];
  output: { id: number; quantity: number; quantityRange: number[] | null } | null;
  auto: boolean; trainers: string[]; sourceItems: number[]; tools: string[]; station: string | null; campTier: number | null; new: boolean;
};
export type Profession = {
  slug: string; icon: number; skillLineId: number; kind: 'crafting' | 'gathering' | 'secondary'; name: LocaleText; maxSkill: number;
  ranks: { name: string; maxSkill: number }[]; recipes: Recipe[];
  items: Record<string, { name: LocaleText; quality: number; icon: number }>;
  trainers: { id: number; name: string; faction: string; zone: string | null; x: number | null; y: number | null }[];
};
export const professions = snapshot.professions as unknown as Profession[];
export const professionBySlug = (slug: string) => professions.find(p => p.slug === slug);
export type RecipeFilters = { q?: string; source?: string; skill?: string; camp?: string; page?: string; fresh?: string };
export function filterRecipes(profession: Profession, filters: RecipeFilters) {
  const query = (filters.q ?? '').normalize('NFKC').trim().toLocaleLowerCase();
  const skill = filterNumber(filters.skill);
  return profession.recipes.filter(r => {
    const names = [r.name.en, r.name.ru, ...r.reagents.flatMap(x => Object.values(profession.items[x.id].name))].join(' ').normalize('NFKC').toLocaleLowerCase();
    return (!query || names.includes(query)) && (skill === undefined || (r.requiredSkill !== null && r.requiredSkill <= skill)) &&
      (filters.camp !== 'yes' || r.campTier !== null) && (filters.fresh !== 'yes' || r.new) &&
      (!filters.source || filters.source === 'all' || (filters.source === 'trainer' && r.trainers.length > 0) || (filters.source === 'recipe' && r.sourceItems.length > 0) || (filters.source === 'automatic' && r.auto));
  });
}
export function pageNumber(value: string | undefined, count: number, size = 50) {
  const number = value && /^\d+$/.test(value) ? Number(value) : 1;
  return Math.max(1, Math.min(Math.ceil(count / size) || 1, Number.isSafeInteger(number) ? number : 1));
}

/** Keep unknown minima separate. The yellow and grey thresholds say nothing about when a skill can be learned. */
export function recipesForPage(profession: Profession, filters: RecipeFilters, size: number) {
  const matches = filterRecipes(profession, filters);
  const unknown = filterNumber(filters.skill) !== undefined ? filterRecipes(
    { ...profession, recipes: profession.recipes.filter(recipe => recipe.requiredSkill === null) },
    { ...filters, skill: undefined },
  ) : [];
  const count = matches.length + unknown.length;
  const page = pageNumber(filters.page, count, size);
  const start = (page - 1) * size;
  return {
    page, pages: Math.max(1, Math.ceil(count / size)),
    recipes: matches.slice(start, start + size),
    unknown: unknown.slice(Math.max(0, start - matches.length), Math.max(0, start + size - matches.length)),
  };
}

/** Use a short name (or a whole word of one) that is searchable with the current filters. */
export function recipeExample(recipes: Recipe[], lang: keyof LocaleText) {
  const names = recipes.map(recipe => recipe.name[lang]);
  return names.find(name => name.length <= 11) ??
    names.flatMap(name => name.split(/\s+/)).find(word => word.length >= 4 && word.length <= 11) ??
    names.find(name => name.length <= 13) ?? '';
}
