import { ArrowRight } from "lucide-react";
import { AtlasButton } from "@/components/atlas";
import { LibrarySearchBox, type LibrarySearchSection } from "@/components/library/LibrarySearchBox";
import { wowHomeCopy } from "./wowHomeCopy";
import styles from "./wowHome.module.css";

/** One field for the whole site: pages, dungeons, bosses and classes by name, then the records of the library. */
export function HomeSearch({ locale, pages }: { locale: "en" | "ru"; pages: LibrarySearchSection[] }) {
  const t = wowHomeCopy[locale];
  return <form className={styles.search} role="search" action={`${locale === "ru" ? "/ru" : ""}/search`} method="get">
    <label htmlFor="home-search" className="sr-only">{t.searchLabel}</label>
    <LibrarySearchBox lang={locale} id="home-search" placeholder={t.searchPlaceholder} sections={pages} required />
    <AtlasButton type="submit" variant="primary" iconAfter={<ArrowRight aria-hidden="true" />}>{t.searchSubmit}</AtlasButton>
  </form>;
}
