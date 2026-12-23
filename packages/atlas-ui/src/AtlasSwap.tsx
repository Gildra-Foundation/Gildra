"use client";

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { settle } from "./motion";

/** A box whose content is replaced in place: a filtered list, the notes of a role. The new content is there at once and settles in 200 ms. `AtlasTabs` does it by itself. */
export function AtlasSwap({ swapKey, direction = 0, className, style, children }: {
  /** Changes when the content is another one. */
  swapKey: unknown;
  /** -1 or 1: the new content comes from the left or the right; 0 lets it rise. */
  direction?: number;
  className?: string;
  /** Styles of the box. */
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
