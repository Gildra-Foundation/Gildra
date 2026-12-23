import type { ReactNode } from "react";
import clsx from "clsx";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "./valyro-ui/basic/Button";
import buttonStyles from "./AtlasButton.module.css";
import styles from "./AtlasPagination.module.css";

type Step = {
  href: string;
  label: ReactNode;
  /** `data-*` attributes of the link. */
  attributes?: Record<`data-${string}`, string | boolean | undefined>;
};

/** One step back and one forward at the end of a list or an article. Plain links; without both it draws nothing. */
export function AtlasPagination({ label, prev, next, status, className }: {
  label: string;
  /** The quiet link on the left. */
  prev?: Step;
  /** The main one: the next page, "Show more". */
  next?: Step;
  /** Between them: "2 of 9". */
  status?: ReactNode;
  className?: string;
}) {
  if (!prev && !next) return null;
  return (
    <nav className={clsx(styles.pagination, className)} aria-label={label}>
      {prev ? (
        <Button asChild variant="ghost" leftIcon={<ArrowLeft aria-hidden="true" />} className={buttonStyles.button}>
          <a href={prev.href} rel="prev" {...prev.attributes}>{prev.label}</a>
        </Button>
      ) : null}
      {status ? <span className={styles.status}>{status}</span> : null}
      {next ? (
        <Button asChild variant="primary" rightIcon={<ArrowRight aria-hidden="true" />} className={buttonStyles.button}>
          <a href={next.href} rel="next" {...next.attributes}>{next.label}</a>
        </Button>
      ) : null}
    </nav>
  );
}
