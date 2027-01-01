"use client";

import { AtlasSection } from "@gildra/atlas-ui/AtlasSection";
import { isReputationActivity } from "@/lib/library/skillLines";
import { gameIdLabel } from "@/lib/library/gameId";
import { isKeystoneGuide } from "@/lib/library/journalGuide";
import { CatalogRecordList, CatalogRecordRow } from "@/components/database/CatalogRecordRow";
import { RecordPreviewButton } from "@/components/database/RecordPreviewButton";
import { libraryCardCopy } from "@/components/library/libraryCardCopy";
import { libraryListSearch, mergeLibraryRows, type LibraryColumn, type LibraryListQuery, type LibraryRecordView } from "@/components/library/libraryRecordView";
import { ListMore } from "@/components/library/ListMore";
import { RecordTable } from "@/components/library/RecordTable";
import { usePagedList } from "@/lib/client/usePagedList";
import type { Lang } from "@/lib/i18n-paths";
import styles from "./libraryResults.module.css";

type Props = {
  lang: Lang;
  /** Facts the records of this dataset have; none — a list of names in two columns. */
  columns: LibraryColumn[];
  rows: LibraryRecordView[];
  /** Cursor of the page after `rows`. */
  next?: string;
  /** The page's query: "show more" asks for the same list from `next` on. */
  query: LibraryListQuery;
  /** Address of the next page for browsers without JavaScript. */
  nextHref?: string;
  iconSymbol?: string;
};

/**
 * The records of a library dataset: a table (icon, name in its quality colour,
 * the facts the dataset really has as columns, the tooltip button), or two
 * columns of compact rows for records without such facts. "Show more" appends the next page in place.
 */
export function LibraryResults({ lang, columns, rows: firstRows, next, query, nextHref, iconSymbol }: Props) {
  const copy = libraryCardCopy[lang];
  const list = usePagedList({
    name: "library", rows: firstRows, next, merge: mergeLibraryRows,
    moreUrl: (cursor) => `/api/platform/library/records?${libraryListSearch(query, cursor, lang)}`,
  });

  const guides = query.dataset === "encounters" && query.product === "wow" ? list.rows.filter(isKeystoneGuide) : [];
  const activities = query.dataset === "professions" && query.product === "wow" ? list.rows.filter(isReputationActivity) : [];
  const rows = guides.length || activities.length ? list.rows.filter(row => !guides.includes(row) && !activities.includes(row)) : list.rows;
  const items = Map.groupBy(rows.filter(row => row.type === "item"), row => row.name);
  const gameId = (row: LibraryRecordView) => row.type === "creature"
    || (row.type === "item" && ((items.get(row.name)?.length ?? 0) > 1 || Number(query.q) === row.externalId))
    ? gameIdLabel(row.externalId) : undefined;
  const preview = (row: LibraryRecordView) => row.hasMapPicture === false ? null : (
    <RecordPreviewButton id={row.id} externalId={row.externalId} type={row.type} lang={lang} iconSymbol={iconSymbol} iconUrl={row.iconUrl}
      labels={{ label: copy.previewLabel([row.name, gameId(row)].filter(Boolean).join(" · ")), loading: copy.previewLoading, error: copy.previewError, retry: copy.retry }}
      className={styles.preview} href={row.href} />
  );
  const track = (row: LibraryRecordView) => ({ id: row.externalId, type: row.type });

  return (
    <div className={styles.list} onClickCapture={list.rememberPlace}>
      {columns.length ? (
        <RecordTable nameLabel={copy.columns.name} columns={columns.map((key) => ({ key, label: copy.columns[key], numeric: key === "itemLevel" || key === "requiredLevel" }))}
          iconSymbol={iconSymbol} actionLabel={copy.preview} rows={rows.map((row) => ({
            id: row.id, href: row.href, name: row.name, iconUrl: row.iconUrl, quality: row.quality, description: [gameId(row), subline(row, columns)].filter(Boolean).join(" · "), track: track(row), action: preview(row),
            facts: { ...row, quality: copy.quality[row.quality as keyof typeof copy.quality] },
          }))} />
      ) : rows.length ? (
        <CatalogRecordList>
          {rows.map((row) => (
            <CatalogRecordRow key={row.id} href={row.href} name={row.name} iconUrl={row.iconUrl} iconSymbol={iconSymbol} quality={row.quality} description={row.type === "pvp_talent" ? undefined : row.description}
              wrapMeta={row.type === "pvp_talent"}
              meta={[gameId(row), row.spellContext, row.slot]} previewId={row.hasMapPicture === false ? undefined : row.id} track={{ event: "catalog_detail_opened", props: track(row) }} action={preview(row)} />
          ))}
        </CatalogRecordList>
      ) : null}

      <ListMore lang={lang} list={list} nextHref={nextHref} styles={styles} />
      {guides.length || activities.length ? (
        <AtlasSection id={guides.length ? "keystone-guide" : "activities"} title={guides.length ? copy.keystoneGuide : copy.activities}>
          <CatalogRecordList>
            {[...guides, ...activities].map(row => <CatalogRecordRow key={row.id} href={row.href} name={row.name} iconUrl={row.iconUrl} description={row.description} />)}
          </CatalogRecordList>
        </AtlasSection>
      ) : null}
    </div>
  );
}

/** Under the name: what the record does, or for an item the slot the table left out as a column. */
function subline(row: LibraryRecordView, columns: LibraryColumn[]) {
  if (row.spellContext) return [row.spellContext, row.description].filter(Boolean).join(" · ");
  if (row.type !== "item") return row.description;
  return columns.includes("slot") ? undefined : row.slot;
}
