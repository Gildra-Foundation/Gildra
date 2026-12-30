"use client";

import { CatalogRecordList, CatalogRecordRow } from "@/components/database/CatalogRecordRow";
import { ListMore } from "@/components/library/ListMore";
import { appendRows, usePagedList } from "@/lib/client/usePagedList";
import type { Lang } from "@/lib/i18n-paths";
import { distinguishSpells, distinctRows, searchListParams, type SearchListQuery, type SearchRow } from "./searchList";
import { useExtraRows } from "./SearchShownCount";
import styles from "./searchPage.module.css";

type Props = {
  lang: Lang;
  rows: SearchRow[];
  /** Cursor of the page after `rows`. */
  next?: string;
  /** The page's query: "show more" asks for the same search from `next` on. */
  query: SearchListQuery;
  /** Address of the next page for browsers without JavaScript. */
  nextHref?: string;
};

/**
 * The records a search found, grouped by type (the type of the best match first)
 * in the shared record rows. "Show more" appends the next page in place,
 * like the library lists.
 */
export function SearchResultsList({ lang, rows: firstRows, next, query, nextHref }: Props) {
  const list = usePagedList({
    name: "search", scope: `${query.game ?? ""}:${query.product ?? "wow"}:`, rows: firstRows, next,
    merge: (rows, more) => distinctRows(appendRows(rows, more)),
    moreUrl: (cursor) => {
      const params = searchListParams(query, cursor);
      params.set("lang", lang);
      return `/api/platform/search/more?${params}`;
    },
  });

  useExtraRows(query.game ?? "wow", list.rows.length - firstRows.length);

  return (
    <div className={styles.found} onClickCapture={list.rememberPlace}>
      {Array.from(Map.groupBy(distinguishSpells(list.rows), (row) => row.typeLabel)).map(([type, group]) => (
        <section key={type} aria-label={type}>
          <h2 className={styles.groupTitle}>{type} <small>{group.length}</small></h2>
          <CatalogRecordList>
            {group.map((row) => (
              <CatalogRecordRow key={row.id} href={row.href} name={row.name}
                iconUrl={row.iconUrl} iconSymbol={row.iconSymbol} quality={row.quality} meta={row.meta} description={row.description} />
            ))}
          </CatalogRecordList>
        </section>
      ))}

      <ListMore lang={lang} list={list} nextHref={nextHref} styles={styles} />
    </div>
  );
}
