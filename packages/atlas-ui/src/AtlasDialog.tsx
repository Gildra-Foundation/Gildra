"use client";

import type { ReactNode, RefObject } from "react";
import clsx from "clsx";
import { Dialog } from "./valyro-ui/feedback/Dialog";
import styles from "./AtlasDialog.module.css";

/**
 * A window over the page for one short task: a name, a choice, a picture. Focus stays inside and returns to the opener;
 * Escape and a press outside close it. On a phone it rises from the lower edge.
 */
export function AtlasDialog({ open, onClose, label, children, variant = "panel", className, initialFocusRef }: {
  /** Whether it is shown. */
  open: boolean;
  /** Asks to close: Escape, a press outside. Set `open` to false here. */
  onClose: () => void;
  label: string;
  children: ReactNode;
  /** `sheet` stands at the lower edge up to 720 px, `panel` only up to 480 px. */
  variant?: "panel" | "sheet";
  className?: string;
  /** What takes focus on opening; the first control unless given. */
  initialFocusRef?: RefObject<HTMLElement | null>;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => { if (!next) onClose(); }}
      aria-label={label}
      size="lg"
      showClose={false}
      className={clsx(styles.dialog, styles[variant], className)}
      layerClassName={styles.layer}
      initialFocusRef={initialFocusRef}
    >
      {children}
    </Dialog>
  );
}
