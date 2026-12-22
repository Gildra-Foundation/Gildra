import { AtlasFrame, AtlasHero, AtlasSkeleton } from "@/components/atlas";
import { libraryCopy } from "@/components/library/libraryCopy";
import styles from "./librarySkeleton.module.css";

type Lang = "en" | "ru";

/** Route loading state of /library/<dataset>: the library trail, a title bar, the search field and rows shaped like the record table. */
export function LibraryDatasetSkeleton({ lang }: { lang: Lang }) {
  const copy = libraryCopy[lang];
  const prefix = lang === "ru" ? "/ru" : "";
  return (
    <AtlasFrame lang={lang} scene="archive" footer={false} dataAttributes={{ "data-library-root": true, "data-book-route-loading": true }}>
      <AtlasHero placeholder breadcrumbs={[{ label: copy.wow, href: prefix || "/" }, { label: copy.library, href: `${prefix}/library` }]} breadcrumbsLabel={copy.breadcrumbsLabel}
        title={<span className={styles.title} aria-hidden="true" />} lede={<span className={styles.lede} aria-hidden="true" />} />
      <div className={styles.body}>
        <div className={styles.field} aria-hidden="true" />
        <AtlasSkeleton variant="rows" count={8} label={copy.loading} />
      </div>
    </AtlasFrame>
  );
}

/** Route loading state of a library record: trail, icon and title bars, the lines of the tooltip. */
export function LibraryRecordSkeleton({ lang }: { lang: Lang }) {
  const copy = libraryCopy[lang];
  const prefix = lang === "ru" ? "/ru" : "";
  return (
    <AtlasFrame lang={lang} scene="archiveDeep" footer={false} dataAttributes={{ "data-database-entity": true, "data-book-route-loading": true }}>
      <AtlasHero placeholder breadcrumbs={[{ label: copy.library, href: `${prefix}/library` }]} breadcrumbsLabel={copy.breadcrumbsLabel}
        title={<span className={styles.recordTitle} aria-hidden="true"><span className={styles.icon} /><span className={styles.title} /></span>} />
      <div className={styles.tooltip}><AtlasSkeleton variant="lines" count={6} label={copy.loading} /></div>
    </AtlasFrame>
  );
}
