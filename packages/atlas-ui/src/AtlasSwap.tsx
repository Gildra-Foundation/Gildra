"use client";

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { settle } from "./motion";

/** A box whose content switches in place: the new content is there at once and settles with the site's short motion. */
export function AtlasSwap({ swapKey, direction = 0, className, style, children }: {
  /** Changes when the content is another one. */
  swapKey: unknown;
  /** −1 / 1: the new content is further to the left / right. */
  direction?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const shown = useRef(swapKey);
  useLayoutEffect(() => {
    if (shown.current === swapKey) return;
    shown.current = swapKey;
    if (box.current) settle(box.current, { direction });
  }, [swapKey, direction]);
  return <div ref={box} className={className} style={{ minWidth: 0, ...style }}>{children}</div>;
}
