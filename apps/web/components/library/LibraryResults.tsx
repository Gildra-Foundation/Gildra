"use client";

import { useCallback, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { ChevronDown } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasHidden } from "@gildra/atlas-ui/AtlasHidden";
import { CatalogRecordList, CatalogRecordRow } from "@/components/database/CatalogRecordRow";
import { RecordPreviewButton } from "@/components/database/RecordPreviewButton";
import { libraryCardCopy } from "@/components/library/libraryCardCopy";
import { libraryListSearch, mergeLibraryRows, type LibraryColumn, type LibraryListQuery, type LibraryRecordView } from "@/components/library/libraryRecordView";
import { RecordTable } from "@/components/library/RecordTable";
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

type Stored = { first: string; extra: LibraryRecordView[]; next?: string; y?: number };

const STORE = "gildra:library-list:";
const RETURN = "gildra:library-return";

function storageKey() {
  return `${STORE}${window.location.pathname}${window.location.search}`;
}

function readStored(first: string): Stored | null {
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(storageKey()) ?? "null") as Stored | null;
    return stored && stored.first === first && Array.isArray(stored.extra) ? stored : null;
  } catch {
    return null;
  }
}

function writeStored(value: Stored) {
  try { window.sessionStorage.setItem(storageKey(), JSON.stringify(value)); } catch { /* private mode or full storage: the list simply starts over */ }
}

/**
 * The records of a library dataset: a table (icon, name in its quality colour,
 * the facts the dataset really has as columns, the tooltip button), or two
 * columns of compact rows for records without such facts. "Show more" appends the next page in place;
 * the loaded rows and the scroll position are kept for the tab session, so
 * coming back from a record lands on the same row.
 */
export function LibraryResults({ lang, columns, rows: initialRows, next: initialNext, query, nextHref, iconSymbol }: Props) {
  const copy = libraryCardCopy[lang];
  const [rows, setRows] = useState(initialRows);
  const [next, setNext] = useState(initialNext);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const restoreY = useRef<number | null>(null);
  const first = initialRows[0]?.id ?? "";

  // Rows loaded before leaving the page come back first (before paint, so the list does not jump).
  useLayoutEffect(() => {
    const stored = readStored(first);
    let returning = false;
    try {
      returning = window.sessionStorage.getItem(RETURN) === storageKey();
      if (returning) window.sessionStorage.removeItem(RETURN);
    } catch { /* storage unavailable */ }
    if (!stored) return;
    if (stored.extra.length) {
      // Session storage is outside React and absent on the server: the stored rows can only join after hydration, before paint.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRows([...initialRows, ...stored.extra]);
      setNext(stored.next);
    }
    if (returning && typeof stored.y === "number") restoreY.current = stored.y;
  }, [first, initialRows]);

  useLayoutEffect(() => {
    if (restoreY.current === null) return;
    const y = restoreY.current;
    restoreY.current = null;
    window.scrollTo({ top: y, behavior: "instant" });
    // The router may still settle the scroll after the transition; keep the row in place once more.
    requestAnimationFrame(() => { if (Math.abs(window.scrollY - y) > 4) window.scrollTo({ top: y, behavior: "instant" }); });
  }, [rows]);

  const remember = useCallback((extra: LibraryRecordView[], cursor: string | undefined, y?: number) => {
    writeStored({ first, extra, next: cursor, y });
  }, [first]);

  // Leaving for a record: remember where the reader was in the list.
  const onClickCapture = (event: MouseEvent<HTMLElement>) => {
    const link = (event.target as Element).closest?.("a[href]");
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    remember(rows.slice(initialRows.length), next, window.scrollY);
    try { window.sessionStorage.setItem(RETURN, storageKey()); } catch { /* storage unavailable */ }
  };

  async function showMore() {
    if (!next || state === "loading") return;
    setState("loading");
    try {
      const response = await fetch(`/api/platform/library/records?${libraryListSearch(query, next, lang)}`);
      if (!response.ok) throw new Error(String(response.status));
      const page = await response.json() as { rows: LibraryRecordView[]; next?: string };
      const merged = mergeLibraryRows(rows, page.rows);
      setRows(merged);
      setNext(page.next);
      setState("idle");
      remember(merged.slice(initialRows.length), page.next);
    } catch {
      setState("error");
    }
  }

  const preview = (row: LibraryRecordView) => (
    <RecordPreviewButton id={row.id} externalId={row.externalId} type={row.type} lang={lang} iconSymbol={iconSymbol} iconUrl={row.iconUrl}
      labels={{ label: copy.previewLabel(row.name), loading: copy.previewLoading, error: copy.previewError, retry: copy.retry }}
      className={styles.preview} errorClassName={styles.previewError} />
  );
  const track = (row: LibraryRecordView) => ({ id: row.externalId, type: row.type });

  return (
    <div className={styles.list} onClickCapture={onClickCapture}>
      {columns.length ? (
        <RecordTable nameLabel={copy.columns.name} columns={columns.map((key) => ({ key, label: copy.columns[key], numeric: key === "itemLevel" || key === "requiredLevel" }))}
          iconSymbol={iconSymbol} actionLabel={copy.preview} rows={rows.map((row) => ({
            id: row.id, href: row.href, name: row.name, iconUrl: row.iconUrl, quality: row.quality, description: subline(row, columns), track: track(row), action: preview(row),
            facts: { ...row, quality: copy.quality[row.quality as keyof typeof copy.quality] },
          }))} />
      ) : (
        <CatalogRecordList>
          {rows.map((row) => (
            <CatalogRecordRow key={row.id} href={row.href} name={row.name} iconUrl={row.iconUrl} iconSymbol={iconSymbol} quality={row.quality} description={row.description}
              meta={[row.slot]} previewId={row.id} track={{ event: "catalog_detail_opened", props: track(row) }} action={preview(row)} />
          ))}
        </CatalogRecordList>
      )}

      {next ? (
        <div className={styles.more}>
          {state === "error" ? <p className={styles.moreError} role="alert">{copy.moreError}</p> : null}
          <AtlasButton variant="secondary" onClick={() => void showMore()} aria-busy={state === "loading" || undefined} disabled={state === "loading"}
            iconAfter={<ChevronDown aria-hidden="true" />}>
            {state === "loading" ? copy.loadingMore : state === "error" ? copy.retry : copy.showMore}
          </AtlasButton>
          {nextHref ? <noscript><a className={styles.nextLink} href={nextHref}>{copy.showMore}</a></noscript> : null}
        </div>
      ) : null}
      <AtlasHidden as="p" role="status">{state === "loading" ? copy.loadingMore : ""}</AtlasHidden>
    </div>
  );
}

/** Under the name: what the record does, or for an item the slot the table left out as a column. */
function subline(row: LibraryRecordView, columns: LibraryColumn[]) {
  if (row.type !== "item") return row.description;
  return columns.includes("slot") ? undefined : row.slot;
}
