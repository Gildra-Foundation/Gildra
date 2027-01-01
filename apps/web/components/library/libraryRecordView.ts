import { isReputationActivity } from "@/lib/library/skillLines";
import { isKeystoneGuide } from "@/lib/library/journalGuide";
import { p, type Lang } from "@/lib/i18n-paths";
import { gameIdLabel } from "@/lib/library/gameId";
import { catalogLocaleView } from "@/lib/catalogLocale";
import { formatNumber } from "@/lib/format";
import { catalogIconUrl } from "@/lib/games/wow/assets";
import { libraryRecordPath } from "@/lib/library/recordPath";
import { entityTypeLabel } from "@/lib/platform/catalog/entityTypeLabel";
import { highlightLabel } from "@/components/database/databaseCopy";
import { formatDuration } from "@/components/database/tooltipText";
import { className, specializationName } from "@/components/database/tooltipNames";
import { cleanGameText } from "@/components/database/gameMarkup";
import { inventoryTypeName } from "@/components/database/inventoryTypes";
import { libraryCardCopy } from "@/components/library/libraryCardCopy";

/**
 * What a dataset list, the "show more" request and the search suggestions need of one
 * catalog record, already in the page language. Built on the server (page and the
 * /api/platform/library route handlers), rendered by the client list, so both render the same row.
 */
export type LibraryRecordView = {
  id: string;
  externalId: number;
  type: string;
  /** The record's own address (`libraryRecordPath`): no redirect on the way. */
  href: string;
  name: string;
  /** Singular record type in the page language ("Предмет"). */
  typeLabel: string;
  iconUrl?: string;
  /** Blizzard item quality 0–7 (data colour of the name and the icon edge). */
  quality?: number;
  itemLevel?: number;
  slot?: string;
  requiredLevel?: number;
  /** Spell school and cast time, as the player reads them. */
  hasMapPicture?: boolean;
  spellContext?: string;
  school?: string;
  castTime?: string;
  /** One short line (NPC title, gem bonus, quest text), cut to a sentence. */
  description?: string;
};

/** Fields of a catalog summary this module reads (GameEntitySummary). */
export type LibrarySummary = {
  id: string; type: string; externalId: number; slug?: string; name: string; product?: string; description?: string;
  iconUrl?: string; iconName?: string; quality?: number; itemLevel?: number; inventoryType?: string; requiredLevel?: number; highlights?: { key: string; value: string }[];
  locale?: string; localeFallback?: boolean;
};

import { isInternalRecord, isPublicSpellSource } from "@/lib/library/internalName";

function shortLine(value: string | undefined, max = 140) {
  const text = (value ?? "").replace(/\s+/g, " ").trim();
  if (!text || /\$(?:@spelldesc|[0-9]*[dD]|[0-9]*s[0-9]+|[st][0-9]+|[A-Za-z]|[<{])/.test(text)) return undefined;
  return text.length > max ? `${text.slice(0, max - 1).replace(/[\s,.;:—-]+\S*$/, "")}…` : text;
}

/** Cast time as a table cell under the "Cast" heading: "Instant", "1.5 sec" (the heading already says what it is). */
export function castTimeLabel(value: string, lang: Lang) {
  const copy = libraryCardCopy[lang];
  if (/^instant$/i.test(value.trim())) return copy.instant;
  const ms = /^(\d+)\s*ms$/i.exec(value.trim());
  if (!ms) return value;
  return Number(ms[1]) === 0 ? copy.instant : formatDuration(Number(ms[1]), lang);
}

/** Separate similarly named player spells and other versions without guessing who casts them. */
function spellSummary(entity: LibrarySummary, lang: Lang) {
  const sources = new Set<string>();
  const copy = libraryCardCopy[lang];
  let range: string | undefined;
  for (const { key, value } of entity.highlights ?? []) {
    if (key === "class_id") sources.add(className(Number(value), lang));
    if (key === "specialization_id") sources.add(specializationName(Number(value), lang));
    if (key === "spell_source" && isPublicSpellSource(value)) sources.add(value.trim());
    if (key === "range_yards" && Number(value) > 0) range = copy.range(formatNumber(Number(value), lang, 2));
  }
  if (entity.type === "pvp_talent") return [...sources].filter(Boolean).join(" · ") || `ID ${entity.externalId}`;
  return [`ID ${entity.externalId}`, ...sources, range].filter(Boolean).join(" · ");
}

export function libraryRecordView(entity: LibrarySummary, lang: Lang, product = "wow"): LibraryRecordView {
  const view = catalogLocaleView({ ...entity, description: entity.description ?? "" }, lang);
  const typeLabel = isKeystoneGuide(entity) ? libraryCardCopy[lang].keystoneGuide : entityTypeLabel(isReputationActivity(entity) ? "activity" : entity.type, lang);
  // An English-only record keeps its English name on the Russian page (game names stay English) instead of "Spell #id".
  const name = view.name || entity.name || `${typeLabel} #${entity.externalId}`;
  const highlight = (key: string) => entity.highlights?.find((entry) => entry.key === key)?.value;
  const required = entity.requiredLevel ?? Number(highlight("required_level")?.match(/\d+/)?.[0]);
  const slot = highlight("inventory_type") ?? inventoryTypeName(entity.inventoryType, lang);
  const school = highlight("school");
  const cast = highlight("cast_time");
  const spellContext = entity.type === "spell" || entity.type === "pvp_talent" ? spellSummary(entity, lang) : undefined;
  const iconUrl = catalogIconUrl(entity, product);
  const description = shortLine(cleanGameText(view.description, lang));
  return {
    id: entity.id,
    externalId: entity.externalId,
    type: entity.type,
    href: libraryRecordPath(lang, entity.type, entity.id, entity.slug || entity.externalId, entity.product || product),
    name,
    typeLabel,
    ...(iconUrl ? { iconUrl } : {}),
    ...(typeof entity.quality === "number" ? { quality: entity.quality } : {}),
    ...(entity.itemLevel ? { itemLevel: entity.itemLevel } : {}),
    ...(slot ? { slot } : {}),
    ...(required > 0 ? { requiredLevel: required } : {}),
    ...(entity.type === "map" ? { hasMapPicture: highlight("map_picture") === "1" } : {}),
    ...(spellContext ? { spellContext } : {}),
    ...(school ? { school: highlightLabel("school", school, lang) } : {}),
    ...(cast ? { castTime: castTimeLabel(cast, lang) } : {}),
    ...(description ? { description } : {}),
  };
}

/**
 * Spells the client keeps for its own scripts ("Error", "Player Detection"): no text and the game's stand-in icon.
 * A page made only of them is shown as it is, so a search for such a name still finds it.
 */
const isScriptSpell = (entity: LibrarySummary) => entity.type === "spell" && entity.iconName === "trade_engineering" && !entity.description?.trim();

/** Types the catalog stores many times over under one name; rows equal in everything a player can see are one row. */
const REPEATED_TYPES = new Set(["spell", "pvp_talent", "area"]);

function distinctRows(rows: LibraryRecordView[]) {
  const seen = new Set<string>();
  return rows.filter((row) => {
    if (!REPEATED_TYPES.has(row.type)) return true;
    const key = JSON.stringify([row.type, row.name, row.description, row.iconUrl, row.school, row.castTime, row.spellContext]);
    return !seen.has(key) && Boolean(seen.add(key));
  });
}

/** Rows of one catalog page for a list: internal records and exact repeats out, the rest as views. */
export function libraryRecordViews(entities: LibrarySummary[], lang: Lang, product = "wow") {
  const listed = entities.filter((entity) => !isInternalRecord(entity.name, entity.type, entity.externalId));
  const known = listed.filter((entity) => !isScriptSpell(entity));
  return distinctRows((known.length ? known : listed).map((entity) => libraryRecordView(entity, lang, product)));
}

/** Rows of `more` that a list does not show yet: neither the same record nor an exact repeat of one. */
export function mergeLibraryRows(rows: LibraryRecordView[], more: LibraryRecordView[]) {
  const known = new Set(rows.map((row) => row.id));
  return distinctRows([...rows, ...more.filter((row) => !known.has(row.id))]);
}

/** Columns of the record table: what a dataset's records really carry. Records without facts are a list of names with their line. */
export type LibraryColumn = "quality" | "slot" | "itemLevel" | "requiredLevel" | "school" | "castTime";

export function libraryColumns(entityType: string, rows?: LibraryRecordView[]): LibraryColumn[] {
  const columns: LibraryColumn[] = entityType === "item" ? ["quality", "slot", "itemLevel", "requiredLevel"] : entityType === "spell" ? ["school", "castTime"] : [];
  // A column that the shown records mostly leave empty is a column of dashes: it is left out.
  if (!rows?.length) return columns;
  return columns.filter((column) => rows.filter((row) => row[column] !== undefined).length >= rows.length * 0.3);
}

// Suggestions: records a player looks for by name come before the spells and quests that share it.
const TYPE_RANK = ["item", "mount", "battle_pet", "toy", "transmog_set", "achievement", "instance", "encounter", "creature",
  "currency", "quest", "faction", "area", "map", "profession", "recipe", "class", "specialization", "pvp_talent", "spell"];

function rank(type: string) {
  const index = TYPE_RANK.indexOf(type);
  return index < 0 ? TYPE_RANK.length - 1 : index;
}

function nameScore(name: string, query: string) {
  const value = name.toLocaleLowerCase();
  if (value === query) return 0;
  if (value.startsWith(query)) return 1;
  if (value.split(/[\s,'«»"()-]+/).some((word) => word.startsWith(query))) return 2;
  return 3;
}

/**
 * Search suggestions: one entry per name and type (the catalog has many spells
 * named like their item), the closest names first, then the kinds of record
 * players search for most; records with an icon win a tie.
 */
export function rankLibrarySuggestions(views: LibraryRecordView[], query: string, limit = 8,
  { lang = "en", product = "wow", filters }: { lang?: Lang; product?: string; filters?: LibraryListQuery } = {}): LibraryRecordView[] {
  const needle = query.trim().toLocaleLowerCase();
  const listed = views.filter(view => !isInternalRecord(view.name, view.type, view.externalId));
  const groups = Map.groupBy(listed, view =>
    `${view.type}:${view.name.toLocaleLowerCase()}:${view.type === "pvp_talent" ? view.spellContext : ""}`);
  const unique = Array.from(groups.values(), group => {
    const first = group[0];
    if (first.type !== "item" && first.type !== "creature") return first;
    const exact = group.find(record => record.externalId === Number(needle));
    if (exact || !group.some(record => record.externalId !== first.externalId)) {
      const match = exact ?? first;
      return { ...match, typeLabel: [match.typeLabel, gameIdLabel(match.externalId)].filter(Boolean).join(" · ") };
    }
    // A group links to all matching versions. No level, slot or required level
    // of an arbitrary representative describes the group as a whole.
    const params = new URLSearchParams({ q: first.name });
    if (product !== "wow") params.set("product", product);
    if (first.type === "item") params.set("type", "items");
    const path = filters
      ? `/library/${filters.dataset}?${libraryListSearch({ ...filters, q: first.name }, "")}`
      : first.type === "creature" ? `/library/npcs?${params}` : `/search?${params}`;
    return { ...first, href: p(lang, path), itemLevel: undefined, requiredLevel: undefined, slot: undefined,
      typeLabel: `${first.typeLabel} · ${libraryCardCopy[lang].versions}` };
  });
  const scored = unique.map((view, index) => ({ view, index, score: nameScore(view.name, needle), type: rank(view.type), icon: view.iconUrl ? 0 : 1 }));
  // Records found only by their text (or by the other language's name) stay out when names match;
  // a query in the other language ("thunderfury" on the Russian page) keeps them all.
  const named = scored.some((entry) => entry.score < 3 || entry.view.name.toLocaleLowerCase().includes(needle));
  return scored
    .filter((entry) => !named || entry.score < 3 || entry.view.name.toLocaleLowerCase().includes(needle))
    .sort((a, b) => a.score - b.score || a.type - b.type || a.icon - b.icon || a.index - b.index)
    .slice(0, limit)
    .map((entry) => entry.view);
}

/** Datasets whose name (in the page language) contains the query: the landing suggests them above the records. */
export function matchLibraryDatasets<T extends { name: string }>(datasets: T[], query: string, limit = 3): T[] {
  const needle = query.trim().toLocaleLowerCase();
  if (needle.length < 2) return [];
  return datasets
    .map((dataset, index) => ({ dataset, index, score: nameScore(dataset.name, needle) }))
    .filter((entry) => entry.score < 3 || entry.dataset.name.toLocaleLowerCase().includes(needle))
    .sort((a, b) => a.score - b.score || a.index - b.index)
    .slice(0, limit)
    .map((entry) => entry.dataset);
}

/** The list query a dataset page and its "show more" request share. */
export type LibraryListQuery = {
  dataset: string; product: string; q: string; facets: string[];
  minLevel?: number; maxLevel?: number; minRequiredLevel?: number; maxRequiredLevel?: number;
};

const SLUG = /^[a-z0-9-]{2,64}$/;
/** The catalog's cursors are opaque and near 300 characters now; the limit only stops nonsense. */
const CURSOR = /^[A-Za-z0-9_=-]{0,1024}$/;
const LEVEL_KEYS = ["minLevel", "maxLevel", "minRequiredLevel", "maxRequiredLevel"] as const;

/** Include even unapplied ranges: submitting the search also submits those controls. */
export function librarySuggestionFilters(fields: FormData) {
  const params = new URLSearchParams();
  for (const key of ["facet", ...LEVEL_KEYS]) {
    for (const value of fields.getAll(key)) if (typeof value === "string" && value.trim()) params.append(key, value.trim());
  }
  return params.toString();
}

function level(value: string | null) {
  if (value === null || value.trim() === "") return undefined;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 && parsed <= 9999 ? parsed : null;
}

/** Validates the query of /api/platform/library/records (the same names as the dataset page URL); null when it is malformed. */
export function parseLibraryListQuery(params: URLSearchParams): (LibraryListQuery & { cursor: string; lang: Lang }) | null {
  const dataset = params.get("dataset") ?? "";
  const product = params.get("product") || "wow";
  const q = (params.get("q") ?? "").trim();
  const cursor = params.get("cursor") ?? "";
  const facets = params.getAll("facet").filter(Boolean);
  if (!SLUG.test(dataset) || !/^[a-z0-9_]{2,64}$/.test(product) || q.length > 200 || !CURSOR.test(cursor)) return null;
  if (facets.length > 8 || facets.some((facet) => facet.length > 192)) return null;
  const levels: Partial<Record<(typeof LEVEL_KEYS)[number], number>> = {};
  for (const key of LEVEL_KEYS) {
    const value = level(params.get(key));
    if (value === null) return null;
    if (value !== undefined) levels[key] = value;
  }
  return { dataset, product, q, facets, cursor, lang: params.get("lang") === "ru" ? "ru" : "en", ...levels };
}

/** Query string of a "show more" request (and of the no-JS next-page link it replaces). */
export function libraryListSearch(query: LibraryListQuery, cursor: string, lang?: Lang) {
  const params = new URLSearchParams();
  if (query.product && query.product !== "wow") params.set("product", query.product);
  if (query.q.trim()) params.set("q", query.q.trim());
  if (cursor) params.set("cursor", cursor);
  for (const facet of query.facets) if (facet) params.append("facet", facet);
  for (const key of LEVEL_KEYS) if (query[key] !== undefined) params.set(key, String(query[key]));
  if (lang) {
    params.set("dataset", query.dataset);
    params.set("lang", lang);
  }
  return params.toString();
}
