"use client";

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { requestJson } from "./request";
import { readStored, readStoredJson, writeStored, writeStoredJson } from "./stored";

type Row = { id: string };
/** Kept for the tab session: the rows after the first page, the cursor after them and where the reader was. */
type Kept<T> = { first: string; extra: T[]; next?: string; y?: number };

/** What was kept for a list, unless the list starts with another record now. */
export function keptList<T>(value: unknown, first: string): Kept<T> | null {
  const kept = value as Kept<T> | null;
  return kept && kept.first === first && Array.isArray(kept.extra) ? kept : null;
}

/** The rows with the ones of the next page they do not have yet. */
export function appendRows<T extends Row>(rows: T[], more: T[]): T[] {
  const known = new Set(rows.map((row) => row.id));
  return [...rows, ...more.filter((row) => !known.has(row.id))];
}

const addressKey = (name: string, scope: string) => `gildra:${name}-list:${scope}${window.location.pathname}${window.location.search}`;
const plainClick = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/**
 * A list whose "show more" appends the next page in place. The loaded rows and the scroll position are
 * kept for the tab session, so coming back from a record lands on the same row. Give the component a
 * `key` that changes with the query.
 */
export function usePagedList<T extends Row>({ name, scope = "", rows: firstRows, next: firstNext, moreUrl, merge = appendRows }: {
  /** Names the list in the session storage. */
  name: "library" | "search";
  /** What tells apart two lists of one address. */
  scope?: string;
  rows: T[];
  /** Cursor of the page after `rows`. */
  next?: string;
  moreUrl: (cursor: string) => string;
  merge?: (rows: T[], more: T[]) => T[];
}) {
  const [rows, setRows] = useState(firstRows);
  const [next, setNext] = useState(firstNext);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const restoreY = useRef<number | null>(null);
  const request = useRef<AbortController | null>(null);
  const first = firstRows[0]?.id ?? "";
  const returnKey = `gildra:${name}-return`;
  const keep = (extra: T[], cursor: string | undefined, y?: number) => writeStoredJson(addressKey(name, scope), { first, extra, next: cursor, y } satisfies Kept<T>, "session");

  // Rows loaded before leaving the page come back first (before paint, so the list does not jump).
  useLayoutEffect(() => {
    const key = addressKey(name, scope);
    const kept = keptList<T>(readStoredJson(key, "session"), first);
    const returning = readStored(returnKey, "session") === key;
    if (returning) writeStored(returnKey, null, "session");
    if (!kept) return;
    if (kept.extra.length) {
      // Session storage is outside React and absent on the server: the stored rows can only join after hydration, before paint.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRows([...firstRows, ...kept.extra]);
      setNext(kept.next);
    }
    if (returning && typeof kept.y === "number") restoreY.current = kept.y;
  }, [first, firstRows, name, returnKey, scope]);

  useLayoutEffect(() => {
    if (restoreY.current === null) return;
    const y = restoreY.current;
    restoreY.current = null;
    window.scrollTo({ top: y, behavior: "instant" });
    // The router may still settle the scroll after the transition; keep the row in place once more.
    requestAnimationFrame(() => { if (Math.abs(window.scrollY - y) > 4) window.scrollTo({ top: y, behavior: "instant" }); });
  }, [rows]);

  useEffect(() => () => request.current?.abort(), []);

  /** For the list's `onClickCapture`: leaving for a record remembers where the reader was. */
  const rememberPlace = (event: MouseEvent<HTMLElement>) => {
    if (!plainClick(event) || !(event.target as Element).closest?.("a[href]")) return;
    keep(rows.slice(firstRows.length), next, window.scrollY);
    writeStored(returnKey, addressKey(name, scope), "session");
  };

  async function showMore() {
    if (!next || state === "loading") return;
    const { signal } = request.current = new AbortController();
    setState("loading");
    try {
      let merged = rows, cursor: string | undefined = next;
      // A page `merge` folded away whole shows nothing: go on to the next one, a few at most.
      for (let pages = 0; cursor && merged.length === rows.length && pages < 5; pages += 1) {
        const page: { rows: T[]; next?: string } = await requestJson(moreUrl(cursor), { signal });
        if (signal.aborted) return;
        merged = merge(rows, page.rows);
        cursor = page.next;
      }
      setRows(merged);
      setNext(cursor);
      setState("idle");
      keep(merged.slice(firstRows.length), cursor);
    } catch {
      if (!signal.aborted) setState("error");
    }
  }

  return { rows, next, state, showMore, rememberPlace };
}
