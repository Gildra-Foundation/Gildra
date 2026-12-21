import type { CSSProperties, ReactNode } from "react";

/** A box whose content switches in place. The switch is instant: content never waits for an effect. */
export function AtlasSwap({ swapKey: _swapKey, direction: _direction, className, style, children }: {
  swapKey: unknown;
  direction?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return <div className={className} style={{ minWidth: 0, ...style }}>{children}</div>;
}
