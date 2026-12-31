import { Suspense } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { AtlasButton, AtlasFrame, AtlasHero } from "@/components/atlas";
import { LibraryDatasetGroups, LibraryLinkGroup } from "@/components/library/LibraryDatasetGroups";
import { pageGlyphs } from "@/components/platform/navigation/SiteGlyphs";
import { withListedCounts } from "@/lib/library/server";
import { getLibraryDatasets } from "@/lib/api/client";
import { libraryProductPath } from "@/lib/library/product";
import { p } from "@/lib/i18n-paths";
import { popularTools } from "./popularTools";
import { LocaleQuerySignal } from "../locale/useLocaleQuery";
import { SearchShortcut } from "./SearchShortcut";
import { SearchRouteForm } from "./SearchRouteForm";
import { SearchCounts, SearchShownCount } from "./SearchShownCount";
import { SearchResultsList } from "./SearchResultsList";
import { searchCopy } from "./searchCopy";
import { distinctRows, searchListParams, type SearchListQuery } from "./searchList";
import { searchRow } from "./searchRow";
import type { Lang } from "@/lib/i18n";
import { catalogGames, type CatalogGameId, type CatalogQueryResult, type SearchKind } from "@/lib/platform/catalog/types";
import { searchIdOutOfRange, searchTooLong, searchTooShort } from "@/lib/platform/catalog/searchQuery";
import styles from "./searchPage.module.css";

const editions: Record<string, string> = { wow_classic: "Classic", wow_classic_era: "Classic Era", wow_classic_hardcore: "Classic Hardcore" };

function searchHref(lang: Lang, query: string, kind: SearchKind, games: CatalogGameId[], product: string) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (product !== "wow") params.set("product", product);
  if (kind !== "all") params.set("type", kind);
  if (games.length < catalogGames.length) games.forEach((game) => params.append("game", game));
  const base = `${lang === "ru" ? "/ru" : ""}/search`;
  return `${base}${params.size ? `?${params}` : ""}`;
}

/** Only games whose catalog can return characters get the Characters tab (WoW search has none). */
function supportsCharacters(games: CatalogGameId[]) {
  return games.some((game) => game !== "wow");
}

/**
 * /search and /ru/search — the library-wide search: the field and the kinds of
 * records in the heading, then the catalog's count of matches and the records
 * grouped by type with "show more" under them. Without a query, or when nothing
 * matches, the page offers the site's tools and the sections of the library.
 * Server-rendered; the client code is the soft-navigating form, the "/" shortcut and the list that appends pages.
 */
export function SearchPage({
  lang,
  query,
  kind,
  selectedGames,
  results,
  product,
  cursor = "",
}: {
  lang: Lang;
  query: string;
  kind: SearchKind;
  product: string;
  selectedGames: CatalogGameId[];
  results: { gameId: CatalogGameId; result: Promise<CatalogQueryResult> }[];
  /** The page was opened at a later page of the results (the next-page address without JavaScript). */
  cursor?: string;
}) {
  const t = searchCopy[lang];
  const prefix = lang === "ru" ? "/ru" : "";
  const kinds = (["all", "items", "characters"] as const).filter((value) => value !== "characters" || kind === "characters" || supportsCharacters(selectedGames));
  const multiGame = catalogGames.length > 1;
  return (
    <AtlasFrame lang={lang} scene="archive" dataAttributes={{ "data-search-root": true }}>
      <LocaleQuerySignal key={JSON.stringify([query, kind, product, selectedGames])} />
      <SearchShortcut inputId="platform-search-input" />
      <AtlasHero
        breadcrumbs={[{ label: t.wow, href: prefix || "/" }, { label: t.library, href: libraryProductPath(`${prefix}/library`, product) }, { label: t.crumb }]}
        breadcrumbsLabel={t.breadcrumbsLabel}
        title={editions[product] ? `${t.title} · ${editions[product]}` : t.title}
        className={styles.hero}
        actions={<>
          <SearchRouteForm key={query} className={styles.searchForm} lengthError={t.tooLong} action={`${prefix}/search`} role="search"
            tabs={query || kind !== "all" ? { query, label: t.kindsLabel, choices: kinds.map((value) => ({
              current: kind === value, href: searchHref(lang, "", value, selectedGames, product),
              title: value === "all" ? t.all : value === "characters" ? t.characters : t.items,
            })) } : undefined}>
            <span className={styles.searchField}>
              <Search className={styles.searchIcon} aria-hidden="true" />
              <input id="platform-search-input" name="q" type="search" aria-label={t.inputLabel} defaultValue={query} placeholder={t.placeholder} autoComplete="off" autoFocus={!query} />
              {product !== "wow" && <input type="hidden" name="product" value={product} />}
              {kind !== "all" ? <input type="hidden" name="type" value={kind} /> : null}
              {selectedGames.length < catalogGames.length ? selectedGames.map((game) => <input key={game} type="hidden" name="game" value={game} />) : null}
              {query
                ? <Link className={styles.clearQuery} href={searchHref(lang, "", "all", selectedGames, product)} aria-label={t.clearQuery}><X aria-hidden="true" /></Link>
                : <kbd title={t.shortcut} aria-label={t.shortcut}>/</kbd>}
            </span>
            <AtlasButton type="submit" variant="primary">{t.submit}</AtlasButton>
          </SearchRouteForm>

        </>}
      />

      <div className={multiGame ? `${styles.layout} ${styles.withGames}` : styles.layout}>
        {multiGame ? (
          <aside className={styles.games}>
            <SearchRouteForm action={`${prefix}/search`}>
              {query ? <input type="hidden" name="q" value={query} /> : null}
              {product !== "wow" && <input type="hidden" name="product" value={product} />}
              {kind !== "all" ? <input type="hidden" name="type" value={kind} /> : null}
              <h2>{t.games}</h2>
              {catalogGames.filter((game) => game.available).map((game) => (
                <label key={game.id}>
                  <input type="checkbox" name="game" value={game.id} defaultChecked={selectedGames.includes(game.id)} />
                  <img src={game.iconUrl} alt="" width="24" height="24" />
                  <span>{game.name}</span>
                </label>
              ))}
              <button type="submit">{t.apply}</button>
            </SearchRouteForm>
          </aside>
        ) : null}

        <section className={styles.results} data-results={query ? "" : undefined} aria-label={query ? t.results : undefined}>
          <SearchCounts key={JSON.stringify([query, kind, product, selectedGames, cursor])}>
            {query && !searchTooLong(query) ? (
              <Suspense fallback={<p className={styles.resultCount} aria-live="polite">{t.counting}</p>}>
                <SearchResultCount product={product} results={results} lang={lang} query={query} />
              </Suspense>
            ) : <SearchStart product={product} lang={lang} />}
            {results.map(({ gameId, result }) => (
              <Suspense key={gameId} fallback={<SearchGameFallback gameId={gameId} lang={lang} />}>
                <SearchGameResults gameId={gameId} result={result} lang={lang} list={{ q: query, kind, product, ...(multiGame ? { game: gameId } : {}) }} cursor={cursor} />
              </Suspense>
            ))}
          </SearchCounts>
        </section>
      </div>
    </AtlasFrame>
  );
}

async function SearchGameResults({
  gameId,
  result: resultPromise,
  lang,
  list,
  cursor,
}: {
  gameId: CatalogGameId;
  result: Promise<CatalogQueryResult>;
  lang: Lang;
  list: SearchListQuery;
  cursor: string;
}) {
  const result = await resultPromise;
  const t = searchCopy[lang];
  const game = catalogGames.find((candidate) => candidate.id === gameId)!;
  if (result.unavailableGames.includes(gameId)) {
    return <p className={styles.notice} role="status">{game.name}: {t.unavailable}</p>;
  }
  if (!result.items.length) return null;
  return (
    // A new query is a new list: the key drops the rows "show more" added to the previous one.
    <SearchResultsList key={`${list.q}|${list.kind}|${list.product}|${cursor}`} lang={lang} rows={distinctRows(result.items.map((item) => searchRow(item, lang)))} next={result.next} query={list}
      nextHref={result.next ? `${lang === "ru" ? "/ru" : ""}/search?${searchListParams(list, result.next)}` : undefined} />
  );
}

function SearchGameFallback({ gameId, lang }: { gameId: CatalogGameId; lang: Lang }) {
  const game = catalogGames.find((candidate) => candidate.id === gameId)!;
  return <p className={styles.pending} aria-live="polite">{searchCopy[lang].searching(game.name)}</p>;
}

async function SearchResultCount({
  product,
  results,
  lang,
  query,
}: {
  product: string;
  results: { gameId: CatalogGameId; result: Promise<CatalogQueryResult> }[];
  lang: Lang;
  query: string;
}) {
  const all = await Promise.all(results.map(({ result }) => result));
  const shown = all.map((result) => distinctRows(result.items.map((item) => searchRow(item, lang))).length);
  const count = shown.reduce((sum, length) => sum + length, 0);
  // What the catalog counted for the query. A search that fits one page is counted by its rows.
  const totals = all.map((result, index) => (result.next ? result.total : shown[index]));
  const total = totals.every((value) => value !== undefined) ? totals.reduce<number>((sum, value) => sum + (value ?? 0), 0) : undefined;
  const unavailable = all.every((result) => result.unavailableGames.length > 0);
  const t = searchCopy[lang];
  // A catalog that did not answer has found nothing and counted nothing: its own line under this one says so.
  if (unavailable) return null;
  return <>
    <p className={styles.resultCount} role="status">{searchIdOutOfRange(query) ? <b>{t.idOutOfRange}</b> : searchTooShort(query) ? <b>{t.tooShort}</b> : !count ? <><b>{t.empty}</b> {t.emptyHint}</> : total !== undefined ? t.foundFor(total, query) : <SearchShownCount lang={lang} initial={count} query={query} />}</p>
    {!count ? <SearchStart product={product} lang={lang} /> : null}
  </>;
}

/** What a player can open without a query: the site's tools and every section of the library. */
async function SearchStart({ lang, product }: { lang: Lang; product: string }) {
  const locale = lang === "ru" ? "ru_RU" : "en_US";
  const datasets = await getLibraryDatasets(locale, product)
    .then((entries) => withListedCounts(entries, locale, product))
    .catch(() => []);
  return (
    <LibraryDatasetGroups product={product} lang={lang} datasets={datasets}>
      <LibraryLinkGroup id="search-tools" title={searchCopy[lang].tools} links={popularTools(lang).map((link) => {
        const Glyph = pageGlyphs[link.icon];
        return { href: p(lang, link.href), name: link.label[lang], icon: <Glyph size={20} /> };
      })} />
    </LibraryDatasetGroups>
  );
}
