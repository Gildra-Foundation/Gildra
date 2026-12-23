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

/** A whole painting with an opening: `window` in per cent (top, right, bottom, left), `clip` the points of its outline. */
export function atlasPictureFrame({ src, window, clip }: { src: string; window: readonly number[]; clip: string }): AtlasFrameKit {
  return { kind: "picture", src, style: { "--frame-window": window.map((side) => `${side}%`).join(" "), "--frame-clip": `polygon(${clip})` } as CSSProperties };
}

/**
 * A frame cut into nine parts: its corners keep their shape and only the straight rails grow. `bands` is the thickness
 * of the sides in pixels of the file, `rail` the thickness of the widest one on the page.
 */
export function atlasRailFrame({ src, width, height, bands }: { src: string; width: number; height: number; bands: readonly number[] }, rail = 16): AtlasFrameKit {
  // Cut past the corner fittings, so a stretched rail never touches them.
  const x = Math.floor(width * .4), y = Math.floor(height * .46), scale = rail / Math.max(...bands);
  const px = (value: number) => `${(value * scale).toFixed(2)}px`;
  return { kind: "rail", style: {
    "--frame-image": `url("${src}")`,
    "--frame-slice": `${y} ${x}`,
    "--frame-border": `${px(y)} ${px(x)}`,
    "--frame-window": bands.map(px).join(" "),
  } as CSSProperties };
}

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
