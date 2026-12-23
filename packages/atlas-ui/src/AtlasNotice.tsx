import type { ReactNode } from "react";
import { Info, TriangleAlert } from "lucide-react";
import clsx from "clsx";
import "./valyro-ui/feedback/Alert.css";
import styles from "./AtlasNotice.module.css";

// Valyro Alert's markup and stylesheet rendered on the server: the vendor component is a client module and pulls IconButton
// and Tooltip for its dismiss button (tests keep the markup in step with feedback/Alert.tsx). It stands on the page from
// the start, so it is no live region.
/** One line the player must know before acting: the realm is offline, the build is for another patch. Not for remarks about the page itself. */
export function AtlasNotice({ title, children, tone = "info", icon, action, className }: {
  /** The fact in a few words. */
  title?: ReactNode;
  /** What follows from it. */
  children?: ReactNode;
  /** `caution` when ignoring it costs something. */
  tone?: "info" | "caution";
  /** Replaces the sign of the tone. */
  icon?: ReactNode;
  /** A button or a link at the end of the line. */
  action?: ReactNode;
  className?: string;
}) {
  const glyph = icon ?? (tone === "caution" ? <TriangleAlert /> : <Info />);
  return (
    <div className={clsx("ui-alert", styles.notice, className)} data-variant={tone === "caution" ? "warning" : "info"} role={tone === "caution" ? "note" : undefined}>
      <span className="ui-alert__icon" aria-hidden="true">{glyph}</span>
      <div className="ui-alert__content">
        {title ? <div className="ui-alert__title">{title}</div> : null}
        {children ? <div className="ui-alert__description">{children}</div> : null}
      </div>
      {action ? <div className="ui-alert__action">{action}</div> : null}
    </div>
  );
}
