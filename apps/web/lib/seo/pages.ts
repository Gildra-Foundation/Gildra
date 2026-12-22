import type { Metadata } from "next";
import type { Lang } from "@/lib/i18n-paths";
import { pageOpenGraph, pairedAlternates } from "./metadata";
import { pageWords, type PageWords, type WordedPath } from "./pageWords";

/**
 * Metadata of a page that exists at `path` and `/ru${path}`: title, description, canonical,
 * hreflang and Open Graph from one set of words, so they cannot disagree. `more` adds or
 * replaces fields (robots, an article's Open Graph).
 */
export function pageMetadata(lang: Lang, path: string, words: PageWords, more: Metadata = {}): Metadata {
  const alternates = pairedAlternates(lang, path);
  return { ...words, alternates, openGraph: pageOpenGraph(lang, { ...words, path: String(alternates.canonical) }), ...more };
}

/** Metadata of one of the site's fixed pages (its words are in ./pageWords.ts). */
export const fixedPageMetadata = (lang: Lang, path: WordedPath, more?: Metadata) => pageMetadata(lang, path, pageWords[path][lang], more);
