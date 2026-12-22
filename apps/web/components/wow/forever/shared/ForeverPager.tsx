import type { Lang } from "@/lib/i18n-paths";
import { ForeverPagerNav } from "./ForeverPagerNav";
import { sharedCopy } from "./sharedCopy";

/**
 * Paging of a list: «Previous» and «Next» with the page between them. Plain links: paging works without JavaScript.
 */
export function ForeverPager({ lang, label, page, pages, prev, next }: {
  lang: Lang;
  /** Accessible name: what is paged («Items», «Class changes»). */
  label: string;
  page: number;
  pages: number;
  /** Address of the previous page (absent on the first). */
  prev?: string;
  /** Address of the next page (absent on the last). */
  next?: string;
}) {
  const t = sharedCopy[lang];
  if (!prev && !next) return null;
  return <ForeverPagerNav label={label}
    prev={prev ? { href: prev, label: t.previous } : undefined}
    next={next ? { href: next, label: t.next } : undefined}
    status={`${page} / ${pages}`} />;
}
