import { AtlasFrame, AtlasHero, AtlasSkeleton } from "@/components/atlas";
import type { Lang } from "@/lib/i18n";
import { searchCopy } from "./searchCopy";
import styles from "./searchPage.module.css";

/** Route loading state of /search: the real heading and placeholders shaped like the results. */
export function SearchPageSkeleton({ lang }: { lang: Lang }) {
  const t = searchCopy[lang];
  return (
    <AtlasFrame lang={lang} scene="archive" footer={false} dataAttributes={{ "data-book-route-loading": true }}>
      <AtlasHero placeholder title={t.title} actions={<div className={styles.skeletonSearch} aria-hidden="true" />} />
      <AtlasSkeleton variant="rows" count={5} label={t.counting} className={styles.skeleton} />
    </AtlasFrame>
  );
}
