"use client";
import { getImageProps } from "next/image";
import { ART_PORTRAIT_MEDIA, ART_PORTRAIT_SIZES } from "./placeholders";
import styles from "./AtlasFrame.module.css";

/**
 * The picture behind the heading. Portrait phones get its phone crop (art
 * direction, see artPortrait): the same pixels the box shows, from a file the
 * phone loads at its display size. The browser picks one source, nothing is
 * downloaded twice.
 *
 * A client component only to keep pages light: a page and its loading screens
 * each send the picture's address, not eight kilobytes of its srcsets.
 */
export function AtlasFrameArt({ src, portrait, blurDataURL, className = styles.art, portraitMedia = ART_PORTRAIT_MEDIA, portraitSizes = ART_PORTRAIT_SIZES }: {
  /** The picture for wide screens. */
  src: string;
  /** The phone crop (`artPortrait(src, position)?.src`). */
  portrait?: string;
  /** A tiny copy shown until the picture arrives. */
  blurDataURL?: string;
  className?: string;
  /** Which screens take the phone crop; the frame's own band unless given. */
  portraitMedia?: string;
  /** How wide the phone crop is drawn there. */
  portraitSizes?: string;
}) {
  const common = { alt: "", fill: true, quality: 50 } as const;
  const { props: wide } = getImageProps({
    ...common, src, sizes: "100vw", loading: "eager", decoding: "async", fetchPriority: "high",
    ...(blurDataURL ? { placeholder: "blur" as const, blurDataURL } : {}),
  });
  // eslint-disable-next-line @next/next/no-img-element -- optimized: getImageProps (same srcset as <Image>)
  if (!portrait) return <img {...wide} alt="" className={className} />;
  const { props: tall } = getImageProps({ ...common, src: portrait, sizes: portraitSizes });
  // React preloads a lone <img> in the document head, not one inside <picture>:
  // preload each source for its own screens. <link> elements (React hoists them
  // into <head>), not ReactDOM.preload(): a hint would make every prefetch of
  // this page download its picture at high priority on whatever page is open.
  return <>
    <link rel="preload" as="image" imageSrcSet={tall.srcSet} imageSizes={tall.sizes} fetchPriority="high" media={portraitMedia} />
    <link rel="preload" as="image" imageSrcSet={wide.srcSet} imageSizes={wide.sizes} fetchPriority="high" media={`not all and ${portraitMedia}`} />
    <picture>
      <source media={portraitMedia} srcSet={tall.srcSet} sizes={tall.sizes} />
      <img {...wide} alt="" className={className} />
    </picture>
  </>;
}
