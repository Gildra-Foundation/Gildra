import { professionName } from "./library/professionNames";
import { craftingText, refiningRecipe } from "./library/crafting";
import { isInternalRecord } from "./library/internalName";
import type { Lang } from "./i18n-paths";

type LocalizedFields = { name: string; description: string; resolvedDescription: string };
type CatalogText = {
  name: string; type?: string; description?: string; locale?: string; resolvedLocale?: string; localeFallback?: boolean;
  localizations?: Record<string, LocalizedFields>; rawDescription?: string; resolvedDescription?: string; tooltip?: unknown;
};

/** A display projection only: keep the API's original source payload intact. */
export function catalogLocaleView<T extends CatalogText>(record: T, lang: Lang): T {
  const display = localizedRecord(record, lang);
  if (lang === "ru" && record.type === "profession" && display.name) {
    return { ...display, name: professionName(display.name) };
  }
  // The game can repeat the English title under ru_RU. Item stats and
  // quest rewards are structured independently of the title and story text.
  if (lang === "ru" && (record.type === "quest" || record.type === "item") && !display.name) {
    const name = record.localizations?.en_US?.name || record.name;
    const blocks = (record.tooltip as { blocks?: { type?: string }[] } | undefined)?.blocks;
    if (name && Array.isArray(blocks)) {
      const facts = blocks.filter(block => record.type === "quest" ? block?.type === "quest_info" :
        block?.type && !["name", "provenance", "description", "name_description", "subtext"].includes(block.type));
      return { ...display, name, localeFallback: true, tooltip: facts.length ? { blocks: facts } : undefined };
    }
  }
  // A package can have an English-only generated heading while its reward
  // rows already contain the requested locale. Preserve just those rows.
  if (record.type === "quest_reward_package" && !display.tooltip && record.tooltip) {
    const blocks = (record.tooltip as { blocks?: { type?: string }[] }).blocks;
    const rewards = Array.isArray(blocks) && blocks.filter(block => block?.type === "quest_reward_package");
    if (rewards && rewards.length) return { ...display, tooltip: { ...record.tooltip, blocks: rewards } };
  }
  if (!display.name?.includes("|A:Professions-") && !record.name?.includes("|A:Professions-")) return display;
  const recipe = record.type === "recipe" ? refiningRecipe(display.tooltip, record.localizations?.en_US?.resolvedDescription ?? "", lang) : undefined;
  if (recipe) return { ...display, ...recipe, name: craftingText(display.name || record.name, lang), resolvedDescription: recipe.description };
  return { ...display, name: craftingText(display.name || record.name, lang),
    description: craftingText(display.description ?? "", lang), resolvedDescription: craftingText(display.resolvedDescription ?? "", lang) };
}

function localizedRecord<T extends CatalogText>(record: T, lang: Lang): T {
  const locale = lang === "ru" ? "ru_RU" : "en_US";
  const source = record.localizations?.[locale];
  // An expansion name can stay in Latin script on a fully localized instance.
  const localizedInstance = record.type === "instance" && lang === "ru" && source?.name
    && /[А-Яа-яЁё]/.test(source.resolvedDescription || source.description || "");
  if (lang === "ru" && record.type === "creature"
    && (!source?.name || wrongName(source.name, lang, record.type))) {
    const english = record.localizations?.en_US?.name;
    if (english && !isInternalRecord(english, "creature")) return { ...record, name: english, localeFallback: true,
      description: "", rawDescription: "", resolvedDescription: "", tooltip: undefined };
  }
  // An explicitly English achievement still tells a player how to earn it.
  // Keep the fallback flag so the UI labels the source and SEO skips the Russian duplicate.
  if (!source && lang === "ru" && record.type === "achievement" && record.localeFallback && record.resolvedLocale === "en_US") {
    const english = record.localizations?.en_US;
    if (english?.name) return { ...record, name: english.name, description: english.resolvedDescription || english.description,
      rawDescription: english.description, resolvedDescription: english.resolvedDescription, tooltip: undefined };
  }
  if (source) {
    const invalidName = !localizedInstance && wrongName(source.name, lang, record.type);
    return { ...record, name: invalidName ? "" : source.name, description: invalidName ? "" : displayText(source.resolvedDescription || source.description, lang),
      rawDescription: invalidName ? "" : displayText(source.description, lang), resolvedDescription: invalidName ? "" : displayText(source.resolvedDescription, lang),
      ...(invalidName || record.localeFallback || (record.resolvedLocale && record.resolvedLocale !== locale) ? { tooltip: undefined } : {}) };
  }
  if (record.localeFallback || (record.resolvedLocale && record.resolvedLocale !== locale) || (record.locale && record.locale !== locale)) {
    return { ...record, name: "", description: "", rawDescription: "", resolvedDescription: "", tooltip: undefined };
  }
  if (wrongName(record.name, lang, record.type)) return { ...record, name: "", description: "", rawDescription: "", resolvedDescription: "", tooltip: undefined };
  return record;
}

/**
 * A name the catalog labels with the page's language but that is not in it: the game left the record
 * untranslated, so "ru_RU" carries the English original ("Bloodthirsty Gaze", "Garrison - Horde - Jewelcrafting 2").
 * A Russian name keeps the game's own Latin parts — expansion names, numerals, abbreviations, a stray Latin
 * letter ("Ювелирное дело Midnight", "Од'рей III", "Братство Трюмных Крыс C") — so only a name without a single
 * Cyrillic letter is English. An English name never carries Cyrillic.
 */
function wrongName(value: string, lang: Lang, type?: string) {
  if (type === "expansion" || type === "product" || value === "World of Warcraft") return false;
  return lang === "ru" ? /[A-Za-z]/.test(value) && !/[А-Яа-яЁё]/.test(value) : /[А-Яа-яЁё]/.test(value);
}
function displayText(value: string | undefined, lang: Lang) {
  if (!value) return value;
  const wrong = lang === "ru" ? /[A-Za-z]/.test(value) && !/[А-Яа-яЁё]/.test(value) : /[А-Яа-яЁё]/.test(value) && !/[A-Za-z]/.test(value);
  return wrong ? "" : value;
}
