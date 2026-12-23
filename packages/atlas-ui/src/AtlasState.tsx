import type { ReactNode } from "react";
import { Inbox } from "lucide-react";
import clsx from "clsx";
import "./valyro-ui/data-display/EmptyState.css";
import "./valyro-ui/basic/Skeleton.css";
import { AtlasHidden } from "./AtlasHidden";
import styles from "./AtlasState.module.css";

// The markup of Valyro's EmptyState and Skeleton on their stylesheets, rendered on the server: the vendor components are
// client modules (tests/valyro.test.mjs keeps the markup in step).

type Title = "h2" | "h3" | "p";

function State({ title, titleAs: Heading = "h3", icon, text, actions, ...rest }: {
  title: ReactNode; titleAs?: Title; icon: ReactNode; text: ReactNode; actions: ReactNode; role: string; className: string;
}) {
  return (
    <div {...rest} data-size="sm">
      <span className="ui-empty-state__icon" aria-hidden="true">{icon}</span>
      <div className="ui-empty-state__text">
        <Heading className="ui-empty-state__title">{title}</Heading>
        {text ? <p className="ui-empty-state__description">{text}</p> : null}
      </div>
      {actions ? <div className="ui-empty-state__actions"><div className={styles.actions}>{actions}</div></div> : null}
    </div>
  );
}

/** Nothing to show: no matches, no runs yet. Say what is missing and give the way out: clear the filters, choose another week. */
export function AtlasEmpty({ title, titleAs, children, action, className }: {
  /** What is missing, in a few words. */
  title: ReactNode;
  /** Its element by its place on the page, `h3` unless given; `p` when it is not a heading. */
  titleAs?: Title;
  /** What to do about it. */
  children?: ReactNode;
  /** A button or a link that helps. */
  action?: ReactNode;
  className?: string;
}) {
  return <State className={clsx("ui-empty-state", styles.state, className)} role="status" title={title} titleAs={titleAs} icon={<Inbox strokeWidth={1.75} />} text={children} actions={action} />;
}

/** Something failed: what happened and what the reader can do. Read out at once. */
export function AtlasError({ title, titleAs, children, actions, code, className }: {
  /** What went wrong, in a few words. */
  title: ReactNode;
  /** As in `AtlasEmpty`. */
  titleAs?: Title;
  /** What the reader can do. */
  children?: ReactNode;
  /** Try again, go elsewhere. */
  actions?: ReactNode;
  /** A code for support, printed small. */
  code?: string;
  className?: string;
}) {
  return <State
    className={clsx("ui-empty-state", styles.state, styles.error, className)} role="alert" title={title} titleAs={titleAs}
    icon={<span className={styles.mark} />}
    text={children || code ? <>{children}{code ? <span className={styles.code}>{code}</span> : null}</> : null}
    actions={actions}
  />;
}

/** Loading, in the shape of what is coming, so nothing jumps when it arrives. */
export function AtlasSkeleton({ variant = "lines", count = 3, label, className }: {
  /** `lines` for text, `rows` for a list or a table, `cards` for a grid. */
  variant?: "lines" | "cards" | "rows";
  /** How many of them. */
  count?: number;
  /** What is loading, for screen readers. */
  label: string;
  className?: string;
}) {
  return (
    <div className={clsx(styles.skeleton, styles[variant], className)} role="status" aria-live="polite" aria-busy="true">
      {Array.from({ length: count }, (_, index) => <span key={index} className={clsx("ui-skeleton", styles.shape)} aria-hidden="true" />)}
      <AtlasHidden>{label}</AtlasHidden>
    </div>
  );
}
