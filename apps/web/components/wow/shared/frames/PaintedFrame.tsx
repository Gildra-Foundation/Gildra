import type { ReactNode } from "react";
import Image from "next/image";
import clsx from "clsx";
import type { PaintedFrameKit } from "./paintedFrames";
import styles from "./paintedFrame.module.css";

/** The rails alone, over a map that fills its box. */
export function PaintedRail({ frame }: { frame: PaintedFrameKit }) {
  return <span className={styles.rail} style={frame.style} aria-hidden="true" />;
}

/** One picture in its painted frame. A frame holds a picture or a map, never another frame. */
export function PaintedFrame({ frame, children, className, sizes }: { frame: PaintedFrameKit; children: ReactNode; className?: string; sizes: string }) {
  return (
    <div className={clsx(styles.frame, className)} data-frame={frame.kind} style={frame.style}>
      <div className={styles.window}>{children}</div>
      {frame.kind === "picture"
        ? <Image src={frame.src} alt="" fill sizes={sizes} className={styles.painting} />
        : <PaintedRail frame={frame} />}
    </div>
  );
}
