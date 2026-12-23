import type { Metadata } from "next";
import { AtlasHidden, AtlasLegalFooter } from "@/components/atlas";
import { pageOpenGraph, SITE_CARD } from "@/lib/seo/metadata";
import { storyLibraryCopy as copy } from "./storyLibraryCopy";
import styles from "./storyLibrary.module.css";

export function storyLibraryMetadata(): Metadata {
  const { title, description } = copy;
  return {
    title,
    description,
    // The manuscript exists only in Russian (lib/routes/registry.ts `only`); the English URL redirects here.
    alternates: { canonical: "/ru/wow/stories", languages: { ru: "/ru/wow/stories" } },
    openGraph: { ...pageOpenGraph("ru", { title, description, path: "/ru/wow/stories" }), images: [SITE_CARD] },
  };
}

/** The supplied book uses document scroll, native dialogs and a 3D cover mesh.
 * A local reading frame preserves that renderer without leaking its global
 * styles or scroll locks into the shared toolbar and other application pages.
 * The page's heading and the site's legal line stay in this document.
 */
export function StoryLibrary() {
  return <>
    <main id="main-content" className={styles.library} lang="ru">
      <AtlasHidden as="h1">{copy.heading}</AtlasHidden>
      <iframe className={styles.room} src="/story-library/index.html" title={copy.frameTitle} data-cookie-notice-space />
    </main>
    <AtlasLegalFooter lang="ru" />
  </>;
}
