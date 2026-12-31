import { readBrowserConsent } from "@/lib/browserConsent";
import { readStoredJson, writeStored, writeStoredJson } from "@/lib/client/stored";

/**
 * "Recently opened" of the quick search: the last inner pages the reader
 * visited, kept in this browser only. Paths are stored without the /ru prefix,
 * titles as the page announced them.
 */
const KEY = "gildra-recent-pages";
const LIMIT = 8;

type RecentPage = { h: string; t: string };

// A translated library slug can change on each language switch. The record UUID stays the same.
const pageKey = (path: string) => path.match(/^\/library\/[^/]+\/([a-f0-9-]{36})(?:\/|$)/i)?.[1]?.toLowerCase() ?? path;

export function readRecentPages(): RecentPage[] {
  const value = readStoredJson(KEY);
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.filter((entry): entry is RecentPage => {
    if (typeof entry?.h !== "string" || typeof entry?.t !== "string") return false;
    const key = pageKey(entry.h);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, LIMIT);
}

export function rememberPage(path: string, title: string) {
  if (path === "/" || !title || readBrowserConsent() !== "accepted") return;
  writeStoredJson(KEY, [{ h: path, t: title }, ...readRecentPages().filter((entry) => pageKey(entry.h) !== pageKey(path))].slice(0, LIMIT));
}

/** The page's own title without the " — WowArcana" tail. */
export function pageTitle() {
  return document.title.replace(/\s*[—|·-]\s*(?:WowArcana|Gildra).*$/i, "").trim();
}

/** Queries the reader searched and then opened a result for, newest first. */
const QUERIES_KEY = "gildra-recent-searches";
const QUERIES_LIMIT = 4;

export function readRecentQueries(): string[] {
  const value = readStoredJson(QUERIES_KEY);
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string" && entry.length > 0).slice(0, QUERIES_LIMIT) : [];
}

export function rememberQuery(query: string) {
  const text = query.trim().slice(0, 60);
  if (text.length < 2 || readBrowserConsent() !== "accepted") return;
  writeStoredJson(QUERIES_KEY, [text, ...readRecentQueries().filter((entry) => entry.toLowerCase() !== text.toLowerCase())].slice(0, QUERIES_LIMIT));
}

export function clearSearchHistory() {
  writeStored(KEY, null);
  writeStored(QUERIES_KEY, null);
}
