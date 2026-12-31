import { professionName } from "@/lib/library/professionNames";
import { incompatibleItemFacets } from "@/lib/library/itemFacets";
import { invalidLibraryBounds, levelInterval, reversedBounds } from "@/lib/library/levelBounds";
import { libraryEditions, libraryProductPath } from "@/lib/library/product";
import { p, type Lang } from "@/lib/i18n-paths";
import { libraryCopy } from "@/components/library/libraryCopy";
import type { ReactNode } from "react";
import Link from "next/link";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { formatNumber } from "@/lib/format";
import { searchIdOutOfRange, searchTooShort } from "@/lib/platform/catalog/searchQuery";
import type { CatalogCategory, CatalogEntityType, CatalogPage, CatalogProduct, LibraryDataset } from "@/lib/api/client";
import { AtlasButton, AtlasError, AtlasField, AtlasHidden, AtlasInput, AtlasSelect, AtlasWorkbench } from "@/components/atlas";
import { CatalogBehavior } from "@/components/database/CatalogBehavior";
import { databaseCopy, FACET_LABELS } from "@/components/database/databaseCopy";
import { LibraryHoverPreview } from "@/components/library/LibraryHoverPreview";
import { LibraryResults } from "@/components/library/LibraryResults";
import { LibrarySearchBox } from "@/components/library/LibrarySearchBox";
import { libraryCardCopy } from "@/components/library/libraryCardCopy";
import { libraryColumns, libraryListSearch, libraryRecordViews, type LibraryListQuery } from "@/components/library/libraryRecordView";
import { offersTypeFacets, type LibraryRail } from "@/components/library/libraryRails";
import styles from "./libraryWorkspace.module.css";
import { LibraryPager } from "@/components/library/LibraryPager";

const FACET_ORDER = ["class", "specialization", "race", "profession", "equipment_slot", "armor_type", "weapon_type", "item_class"];
const ROOT_ID = "catalog-workspace";
const RESULTS_ID = "catalog-results";
const LEVELS = ["minLevel", "maxLevel", "minRequiredLevel", "maxRequiredLevel"] as const;

type State = { product: string; q: string; cursor: string; facets: string[] } & Record<(typeof LEVELS)[number], string>;

function href(base: string, state: State) {
  const params = new URLSearchParams();
  if (state.product && state.product !== "wow") params.set("product", state.product);
  if (state.q.trim()) params.set("q", state.q.trim());
  if (state.cursor) params.set("cursor", state.cursor);
  for (const facet of state.facets) if (facet) params.append("facet", facet);
  for (const key of LEVELS) if (state[key]) params.set(key, state[key]);
  return params.size ? `${base}?${params}` : base;
}

type Filter = { id: string; label: string; categories: CatalogCategory[] };

const level = (value: string) => (value && Number.isFinite(Number(value)) ? Number(value) : undefined);

/**
 * Records of one library dataset: the rail holds the name search with instant
 * suggestions, every filter as a select (they submit on change; phones fold
 * them under one "Filters" toggle), the level bounds and the other datasets of
 * the same area; beside it the applied filters as chips with one reset and the
 * records with "show more". Server-rendered links and GET forms;
 * CatalogBehavior upgrades them to soft navigation, LibraryHoverPreview shows
 * the in-game tooltip on hover.
 */
export function LibraryWorkspace({ lang, dataset, catalog, categories, entityType, products, totalCount, query = "", selectedProduct = "wow", selectedFacets = [], cursor = "", levels, rails = [], siblings, failed = false }: {
  lang: Lang; dataset: Pick<LibraryDataset, "slug" | "name" | "entityType" | "entityCount" | "applicability">; catalog: CatalogPage; categories: CatalogCategory[];
  entityType?: CatalogEntityType; products: CatalogProduct[]; totalCount?: ReactNode;
  query?: string; selectedProduct?: string; selectedFacets?: string[]; cursor?: string;
  levels: Record<(typeof LEVELS)[number], string>; rails?: LibraryRail[];
  /** The other datasets of the same area. */
  siblings?: { title: string; links: { slug: string; name: string; href: string }[] };
  /** The catalog did not answer this filtered list: the page stays, the list says so. */
  failed?: boolean;
}) {
  const copy = databaseCopy[lang];
  const ru = lang === "ru";
  const facets = selectedFacets.filter(Boolean);
  const items = dataset.entityType === "item";
  const base = `${ru ? "/ru" : ""}/library/${encodeURIComponent(dataset.slug)}`;
  const state: State = { product: selectedProduct, q: query, cursor: "", facets, ...(items ? levels : { minLevel: "", maxLevel: "", minRequiredLevel: "", maxRequiredLevel: "" }) };
  const link = (patch: Partial<State>) => href(base, { ...state, ...patch });

  // Rails (picked categories of the dataset) first, then the other facets of the type; each one select.
  // A facet a rail already offers (slot, item class…) is not offered twice.
  const railFacets = new Set(rails.flatMap((rail) => rail.categories.map((category) => category.facet)));
  const filters: Filter[] = [
    ...rails.map((rail) => ({ id: rail.id, label: rail.label, categories: rail.categories })),
    ...(offersTypeFacets(dataset) ? groupFacets(categories) : []).filter(([facet, entries]) => entries.length > 1 && !railFacets.has(facet))
      .map(([facet, entries]) => ({ id: facet, label: FACET_LABELS[facet][ru ? 1 : 0], categories: entries })),
  ];
  const selectedCategory = (filter: Filter) => filter.categories.find((category) => facets.includes(category.path));
  const known = new Map(filters.flatMap((filter) => filter.categories.map((category) => [category.path, category] as const)));
  const ranges = items ? ([
    [copy.itemChip, "minLevel", "maxLevel"],
    [copy.characterChip, "minRequiredLevel", "maxRequiredLevel"],
  ] as const).filter(([, from, to]) => levels[from] || levels[to]) : [];
  const levelCount = ranges.length;
  const invalidBounds = invalidLibraryBounds(state);
  const tooShort = searchTooShort(query);
  const invalidId = searchIdOutOfRange(query);
  const narrowed = Boolean(query.trim() || facets.length || levelCount);
  const rows = libraryRecordViews(catalog.data, lang, selectedProduct);
  const next = catalog.pagination.hasMore && catalog.pagination.nextCursor ? catalog.pagination.nextCursor : undefined;
  const listQuery: LibraryListQuery = {
    dataset: dataset.slug, product: selectedProduct, q: query, facets,
    minLevel: level(state.minLevel), maxLevel: level(state.maxLevel), minRequiredLevel: level(state.minRequiredLevel), maxRequiredLevel: level(state.maxRequiredLevel),
  };
  const zeroResults = !catalog.data.length && narrowed && !failed && !invalidBounds && !tooShort && !invalidId ? JSON.stringify({ query, type: dataset.entityType, facets: facets.join(",") }) : undefined;
  const hidden = (fields: Record<string, string>) => Object.entries(fields).filter(([key, value]) => value && !(key === "product" && value === "wow"))
    .map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />);
  const filterCount = facets.length + levelCount + (selectedProduct === "wow" ? 0 : 1);
  const hasFilters = filters.length > 0 || products.length > 1 || items;

  return (
    <section id={ROOT_ID} className={styles.workspace} aria-label={dataset.name}>
      <CatalogBehavior rootId={ROOT_ID} lang={lang} zeroResults={zeroResults} />

      <AtlasWorkbench width={280} rail={<>
        {/* Leaving a filtered list also discards unsubmitted drafts, including errors in collapsed controls. */}
        <form key={narrowed ? "filtered" : "all"} className={styles.toolbar} role="search" action={base} method="get" data-catalog-form data-track="catalog_search_submitted" data-track-props={JSON.stringify({ type: dataset.entityType })}>
          <div className={styles.search}>
            <AtlasHidden><label htmlFor="library-dataset-search">{copy.searchLabel(dataset.name)}</label></AtlasHidden>
            <LibrarySearchBox key={query} lang={lang} id="library-dataset-search" defaultValue={query} placeholder={copy.searchPlaceholder} dataset={dataset.slug} product={selectedProduct} />
            <AtlasButton type="submit" variant="primary" className={styles.submit} aria-label={copy.searchSubmit}><Search aria-hidden="true" /></AtlasButton>
          </div>
          {selectedProduct === "wow" || products.length > 1 ? null : hidden({ product: selectedProduct })}
          {hasFilters ? (
            <>
              {/* Phones fold the selects under one toggle (a checkbox, so it works without JavaScript); wider screens always show them. */}
              <input id="library-filters-toggle" type="checkbox" defaultChecked={invalidBounds} className={styles.filtersToggle} aria-controls="library-filters" />
              <label htmlFor="library-filters-toggle" className={styles.filtersButton}>
                <SlidersHorizontal aria-hidden="true" />{libraryCardCopy[lang].filters}{filterCount ? <b>{filterCount}</b> : null}
              </label>
              <div id="library-filters" className={styles.filters}>
                {filters.map((filter) => (
                  <AtlasField key={filter.id} label={filter.label} htmlFor={`library-filter-${filter.id}`} className={styles.field}>
                    <AtlasSelect id={`library-filter-${filter.id}`} name="facet" defaultValue={selectedCategory(filter)?.path ?? ""} data-autosubmit key={`${filter.id}:${facets.join(",")}`}>
                      <option value="">{copy.any}</option>
                      {filter.categories.map((category) => <option key={category.id} value={category.path}>{categoryName(category, lang)}{category.facet === "equipment_slot" ? null : ` · ${formatNumber(category.count, lang)}`}</option>)}
                    </AtlasSelect>
                  </AtlasField>
                ))}
                {/* Facets chosen by URL that no select offers stay applied. */}
                {facets.filter((facet) => !known.has(facet)).map((facet) => <input key={facet} type="hidden" name="facet" value={facet} />)}
                {items ? <>
                  {([[copy.itemLevel, "minLevel", "maxLevel", copy.itemLevelFrom, copy.itemLevelTo], [copy.charLevel, "minRequiredLevel", "maxRequiredLevel", copy.charLevelFrom, copy.charLevelTo]] as const).map(([title, from, to, fromLabel, toLabel]) => {
                    const reversed = reversedBounds(levels[from], levels[to]);
                    const message = `library-range-${from}`;
                    return (
                      <fieldset key={`${from}:${levels[from]}:${levels[to]}`} className={styles.levels} data-level-range>
                        <legend>{title}</legend>
                        <AtlasInput name={from} type="number" aria-invalid={reversed} aria-describedby={reversed ? message : undefined} min="0" max="9999" inputMode="numeric" defaultValue={levels[from]} placeholder={copy.from} aria-label={fromLabel} />
                        <AtlasInput name={to} type="number" aria-invalid={reversed} aria-describedby={reversed ? message : undefined} min="0" max="9999" inputMode="numeric" defaultValue={levels[to]} placeholder={copy.to} aria-label={toLabel} />
                        <div className={styles.rangeError} hidden={!reversed} data-range-error>
                          <span id={message} role="alert">{libraryCardCopy[lang].invalidRange}</span>
                          <AtlasButton type="button" size="sm" data-swap-range>{libraryCardCopy[lang].swapRange}</AtlasButton>
                        </div>
                      </fieldset>
                    );
                  })}
                  <AtlasButton type="submit" size="sm">{copy.apply}</AtlasButton>
                </> : null}
                {products.length > 1 ? (
                  <AtlasField label={copy.gameVersion} htmlFor="library-product" className={styles.field}>
                    <AtlasSelect id="library-product" name="product" defaultValue={selectedProduct} data-autosubmit key={selectedProduct}>
                      {products.map((product) => <option key={product.slug} value={product.slug}>{product.name}</option>)}
                    </AtlasSelect>
                  </AtlasField>
                ) : null}
              </div>
            </>
          ) : null}
        </form>
        {siblings?.links.length ? (
          <nav className={styles.siblings} aria-label={siblings.title}>
            <p>{siblings.title}</p>
            <ul>{siblings.links.map((entry) => <li key={entry.slug}><Link href={entry.href} prefetch={false} aria-current={entry.slug === dataset.slug ? "page" : undefined}>{entry.name}</Link></li>)}</ul>
          </nav>
        ) : null}
      </>}>
      <div className={styles.results} id={RESULTS_ID}>
        {narrowed || selectedProduct !== "wow" ? (
          <div className={styles.applied} aria-live="polite">
            {totalCount}
            <ul className={styles.chips} aria-label={copy.appliedLabel}>
              {selectedProduct !== "wow" ? <li><a className={styles.chip} href={link({ product: "wow" })} data-catalog-nav>
                {libraryEditions[selectedProduct]}<X aria-hidden="true" /><AtlasHidden>{copy.remove}</AtlasHidden>
              </a></li> : null}
              {query.trim() ? <li><a className={styles.chip} href={link({ q: "" })} data-catalog-nav>«{query.trim()}»<X aria-hidden="true" /><AtlasHidden>{copy.remove}</AtlasHidden></a></li> : null}
              {facets.map((facet) => (
                <li key={facet}><a className={styles.chip} href={link({ facets: facets.filter((entry) => entry !== facet) })} data-catalog-nav>
                  {known.get(facet) ? categoryName(known.get(facet)!, lang) : facet.split("/").pop()}<X aria-hidden="true" /><AtlasHidden>{copy.remove}</AtlasHidden>
                </a></li>
              ))}
              {ranges.map(([label, from, to]) => (
                <li key={from}><a className={styles.chip} href={link({ [from]: "", [to]: "" })} data-catalog-nav>
                  {label} {levelInterval(levels[from], levels[to])}<X aria-hidden="true" /><AtlasHidden>{copy.remove}</AtlasHidden>
                </a></li>
              ))}
            </ul>
            <a className={styles.reset} href={base} data-catalog-nav>{copy.reset}</a>
          </div>
        ) : null}
        {/* Record names are row headers (h1 → h2 for screen readers, the table carries the rest). */}
        <AtlasHidden as="h2">{copy.resultsLabel(dataset.name)}</AtlasHidden>
        {rows.length || next ? (
          <>
            {/* A new query is a new list: the key drops the rows "show more" added to the previous one. */}
            <LibraryResults key={`${libraryListSearch(listQuery, cursor)}`} lang={lang} columns={libraryColumns(dataset.entityType, rows)}
              rows={rows} next={next} query={listQuery} nextHref={next ? link({ cursor: next }) : undefined} iconSymbol={entityType?.iconSymbol} />
            <LibraryHoverPreview rootId={RESULTS_ID} lang={lang} iconSymbol={entityType?.iconSymbol} loadingLabel={libraryCardCopy[lang].hoverLoading} />
          </>
        ) : invalidBounds ? null : failed ? (
          <AtlasError title={libraryCardCopy[lang].moreError} titleAs="h3"
            actions={<AtlasButton data-catalog-retry>{libraryCardCopy[lang].retry}</AtlasButton>} />
        ) : (
          <div className={styles.empty} role="status">
            {dataset.entityCount === 0 ? <>
              <h3>{dataset.applicability === "not_applicable" ? libraryCopy[lang].unavailableProduct : libraryCopy[lang].emptyProduct}</h3>
              <div className={styles.applied}>
                <Link className={styles.reset} href={p(lang, libraryProductPath("/library", selectedProduct))}>{libraryCopy[lang].datasetsTitle}</Link>
                {selectedProduct !== "wow" && <Link className={styles.reset} href={base}>{libraryCopy[lang].openRetail}</Link>}
              </div>
            </>
              : incompatibleItemFacets(facets) ? <h3>{libraryCardCopy[lang].incompatibleTypes}</h3>
              : invalidId ? <h3>{libraryCardCopy[lang].idOutOfRange}</h3>
              : tooShort ? <h3>{libraryCardCopy[lang].tooShort}</h3>
                : <><h3>{copy.emptyTitle}</h3><p>{copy.emptyText}</p></>}
          </div>
        )}
        {/* A page opened at a cursor (old links, no JavaScript) can go back to the start of the list. */}
        {cursor ? <LibraryPager label={copy.pagesLabel} prev={{ href: link({ cursor: "" }), label: copy.back, attributes: { "data-catalog-nav": true } }} /> : null}
      </div>
      </AtlasWorkbench>
    </section>
  );
}

/** The RU client calls the trade-goods class «Хозяйственные товары»; the library names it like its dataset. */
const CATEGORY_NAMES: Record<string, Partial<Record<Lang, string>>> = {
  "item-types/trade-goods": { ru: "Ремесленные товары" },
};

function categoryName(category: CatalogCategory, lang: Lang) {
  if (category.facet === "profession" && lang === "ru") return professionName(category.name);
  return CATEGORY_NAMES[category.path]?.[lang] ?? category.name;
}

function groupFacets(categories: CatalogCategory[]) {
  const grouped = new Map<string, CatalogCategory[]>();
  for (const category of categories) {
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
