import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import clsx from "clsx";
import styles from "./AtlasPictureFrame.module.css";

/**
 * A painted frame, described by the app that owns the painting.
 * `picture` is a whole 3:2 painting with a measured opening: it only ever scales as one piece.
 * Its style sets `--frame-window` (inset of the opening) and `--frame-clip` (its outline).
 * `rail` is a nine-slice frame: `--frame-image`, `--frame-slice`, `--frame-border`, `--frame-window`.
 */
export type AtlasFrameKit =
  | { kind: "picture"; src: string; style: CSSProperties }
  | { kind: "rail"; style: CSSProperties };

/** The rails alone, over a map that fills its box. */
export function AtlasFrameRail({ frame }: { frame: AtlasFrameKit }) {
  return <span className={styles.rail} style={frame.style} aria-hidden="true" />;
}

/** One picture in its painted frame. A frame holds a picture or a map, never another frame. */
export function AtlasPictureFrame({ frame, children, className, sizes }: { frame: AtlasFrameKit; children: ReactNode; className?: string; sizes: string }) {
  return (
    <div className={clsx(styles.frame, className)} data-frame={frame.kind} style={frame.style}>
      <div className={styles.window}>{children}</div>
      {frame.kind === "picture"
        ? <Image src={frame.src} alt="" fill sizes={sizes} className={styles.painting} />
        : <AtlasFrameRail frame={frame} />}
    </div>
  );
}
