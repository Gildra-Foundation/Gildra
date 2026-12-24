import { ChevronDown } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasHidden } from "@gildra/atlas-ui/AtlasHidden";
import { libraryCardCopy } from "@/components/library/libraryCardCopy";
import type { Lang } from "@/lib/i18n-paths";

/** "Show more" under a `usePagedList` list, in the classes of the page that shows it. */
export function ListMore({ lang, list: { next, state, showMore }, nextHref, styles }: {
  lang: Lang;
  list: { next?: string; state: "idle" | "loading" | "error"; showMore: () => Promise<void> };
  /** Address of the next page for browsers without JavaScript. */
  nextHref?: string;
  styles: Record<string, string>;
}) {
  const copy = libraryCardCopy[lang];
  const loading = state === "loading";
  return (
    <>
      {next ? (
        <div className={styles.more}>
          {state === "error" ? <p className={styles.moreError} role="alert">{copy.moreError}</p> : null}
          <AtlasButton variant="secondary" onClick={() => void showMore()} aria-busy={loading || undefined} disabled={loading}
            iconAfter={<ChevronDown aria-hidden="true" />}>
            {loading ? copy.loadingMore : state === "error" ? copy.retry : copy.showMore}
          </AtlasButton>
          {nextHref ? <noscript><a className={styles.nextLink} href={nextHref}>{copy.showMore}</a></noscript> : null}
        </div>
      ) : null}
      <AtlasHidden as="p" role="status">{loading ? copy.loadingMore : ""}</AtlasHidden>
    </>
  );
}
