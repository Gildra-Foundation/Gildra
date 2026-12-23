import type { ReactNode } from "react";
import clsx from "clsx";
import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react";
import "./valyro-ui/navigation/Pagination.css";
import { pageRange } from "./pageRange";
import styles from "./AtlasPageLinks.module.css";

/** Numbered pages of a long list as plain links: every page has its own address and works without a script. For one step back and forth take `AtlasPagination`. */
export function AtlasPageLinks({ page, pageCount, href, label, labels, className }: {
  /** The page being shown, from 1. */
  page: number;
  /** Pages in all; a single one draws nothing. */
  pageCount: number;
  /** Address of a page. */
  href: (page: number) => string;
  label: string;
  /** Words for screen readers. */
  labels: { previous: string; next: string; page: (n: number) => string };
  className?: string;
}) {
  if (pageCount <= 1) return null;
  const step = (target: number, rel: "prev" | "next", text: string, icon: ReactNode) =>
    target < 1 || target > pageCount ? (
      <span className="ui-pagination__item" data-kind="step" aria-disabled="true" aria-label={text}>{icon}</span>
    ) : (
      <a className="ui-pagination__item" data-kind="step" href={href(target)} rel={rel} aria-label={text}>{icon}</a>
    );
  return (
    <nav className={clsx("ui-pagination", styles.pages, className)} data-size="md" aria-label={label}>
      <ul className="ui-pagination__list">
        <li>{step(page - 1, "prev", labels.previous, <ChevronLeft aria-hidden="true" />)}</li>
        {pageRange(page, pageCount).map((item) =>
          typeof item === "number" ? (
            <li key={item}>
              <a className="ui-pagination__item" href={href(item)} aria-current={item === page ? "page" : undefined} aria-label={labels.page(item)}>{item}</a>
            </li>
          ) : (
            <li key={item} className="ui-pagination__ellipsis" aria-hidden="true"><MoreHorizontal /></li>
          ),
        )}
        <li>{step(page + 1, "next", labels.next, <ChevronRight aria-hidden="true" />)}</li>
      </ul>
    </nav>
  );
}
