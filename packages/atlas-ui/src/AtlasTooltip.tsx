"use client";

import { cloneElement, isValidElement, useSyncExternalStore, type ReactNode } from "react";
import { lessMotion, subscribeSiteMotion } from "./motionPreference";
import clsx from "clsx";
import { Tooltip } from "./valyro-ui/basic/Tooltip";
import styles from "./AtlasTooltip.module.css";

const reducedOnServer = () => true;
function subscribeMotion(callback: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", callback);
  const unsubscribe = subscribeSiteMotion(callback);
  return () => { media.removeEventListener("change", callback); unsubscribe(); };
}

/** A short explanation of a word or a sign on hover and focus. Never the only place of an important fact: a phone has no hover. */
export function AtlasTooltip({ content, children, focusable = false, placement = "top", className }: {
  /** What is explained: a line, or `AtlasItemCard`. */
  content: ReactNode;
  /** One element: the word, the link or the button. */
  children: ReactNode;
  /** Lets Tab reach a plain word; links and buttons do not need it. */
  focusable?: boolean;
  /** The side it opens on while there is room. */
  placement?: "top" | "bottom";
  className?: string;
}) {
  const reduced = useSyncExternalStore(subscribeMotion, lessMotion, reducedOnServer);
  const trigger = isValidElement<{ className?: string; tabIndex?: number }>(children)
    ? cloneElement(children, { className: clsx(styles.anchor, children.props.className, className), tabIndex: focusable ? 0 : children.props.tabIndex })
    : <span className={clsx(styles.anchor, className)} tabIndex={focusable ? 0 : undefined}>{children}</span>;
  return <Tooltip content={content} placement={placement} animation={reduced ? "fade" : "spring"} delay={200}>
    {trigger}
  </Tooltip>;
}
