import type { LibraryRecordView } from "@/components/library/libraryRecordView";
import { requestJson } from "@/lib/client/request";
import { searchIdOutOfRange, searchTooLong, searchTooShort } from "@/lib/platform/catalog/searchQuery";
import type { SiteSearchLang } from "./siteSearchCopy";

/** What the quick search shows of a library record. */
export type LibraryHit = Pick<LibraryRecordView, "id" | "href" | "name" | "typeLabel" | "iconUrl">;

/** Records of the library in the quick search: a few, the rest is one row away on the search page. */
export const LIBRARY_LIMIT = 5;

export function quickSearchIssue(query: string) {
  if (searchTooLong(query)) return "tooLong";
  return searchIdOutOfRange(query) ? "idOutOfRange" : null;
}

/** Never send malformed IDs or oversized searches to the catalog. */
export function libraryQueryKey(query: string, lang: SiteSearchLang) {
  const trimmed = query.trim();
  return !trimmed || quickSearchIssue(trimmed) || searchTooShort(trimmed) ? "" : `${lang}|${trimmed.toLocaleLowerCase()}`;
}

export function librarySuggestUrl(query: string, lang: SiteSearchLang) {
  return `/api/platform/library/suggest?${new URLSearchParams({ q: query.trim(), lang, product: "wow" })}`;
}

/** The records of a suggestions answer the dialog lists: named, with an address, no more than the limit. */
export function libraryHits(payload: unknown, limit = LIBRARY_LIMIT): LibraryHit[] {
  const records = (payload as { records?: unknown } | null)?.records;
  if (!Array.isArray(records)) return [];
  return (records as Partial<LibraryHit>[])
    .filter((record): record is LibraryHit => typeof record?.id === "string" && typeof record.href === "string" && record.href.startsWith("/") && typeof record.name === "string" && record.name.trim() !== "")
    .slice(0, limit)
    .map(({ id, href, name, typeLabel, iconUrl }) => ({ id, href, name, typeLabel: typeLabel ?? "", ...(iconUrl ? { iconUrl } : {}) }));
}

const known = new Map<string, LibraryHit[]>();

/** Records already fetched for this query in this page life. */
export const knownLibraryHits = (key: string) => known.get(key);

/** Fetches a query's records once per page life; a failed request is asked again next time. */
export async function loadLibraryHits(query: string, lang: SiteSearchLang, signal?: AbortSignal): Promise<LibraryHit[]> {
  const key = libraryQueryKey(query, lang);
  if (!key) return [];
  const cached = known.get(key);
  if (cached) return cached;
  const hits = libraryHits(await requestJson(librarySuggestUrl(query, lang), { signal }));
  if (known.size > 200) known.clear();
  known.set(key, hits);
  return hits;
}
