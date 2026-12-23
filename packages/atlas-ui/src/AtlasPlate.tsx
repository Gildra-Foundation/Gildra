import type { CSSProperties, HTMLAttributes } from "react";
import clsx from "clsx";
import styles from "./AtlasPlate.module.css";

type Sides = readonly [top: number, right: number, bottom: number, left: number];

/** A painted nine-slice plate as its owner measured it, in pixels of the picture. */
export type AtlasPlateArt = {
  /** Address of the painting. */
  src: string;
  /** Where the corners end. */
  slice: Sides;
  /** Thickness of the rails between the corners. */
  rail: Sides;
  /** Rails with a carved pattern repeat it; plain ones stretch without a seam. */
  carved?: boolean;
};

/** The variables both classes of AtlasPlate.module.css read. `scale` turns pixels of the picture into pixels of the page. */
export function atlasPlateStyle({ src, slice, rail, carved }: AtlasPlateArt, scale = .14): CSSProperties {
  const sides = ["top", "right", "bottom", "left"] as const;
  return {
    "--plate-image": `url("${src}")`, "--plate-slice": slice.join(" "), "--plate-repeat": carved ? "round" : "stretch",
    ...Object.fromEntries(sides.flatMap((side, index) => [
      [`--plate-${side}`, `${(slice[index] * scale).toFixed(2)}px`],
      [`--plate-rail-${side}`, `${(rail[index] * scale).toFixed(2)}px`],
    ])),
  } as CSSProperties;
}

/** The key block of a page on its thin painted plate: a boss, a map, a tier list. One on a page, never one inside another. */
export function AtlasPlate({ art, scale = .14, variant = "plate", className, style, ...rest }: HTMLAttributes<HTMLDivElement> & {
  /** The painting and its measures. */
  art: AtlasPlateArt;
  /** Pixels of the page for one pixel of the painting: a smaller number, a thinner rail. */
  scale?: number;
  /** `plate` lays the material under the content, `rim` draws only the rails over a map or a picture. */
  variant?: "plate" | "rim";
}) {
  return <div {...rest} className={clsx(variant === "rim" ? styles.rim : styles.plate, className)} style={{ ...atlasPlateStyle(art, scale), ...style }} />;
}
