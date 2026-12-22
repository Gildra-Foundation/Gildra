import type { CSSProperties, ReactNode } from "react";
import { getImageProps } from "next/image";
import clsx from "clsx";
import { AtlasFrameFooter } from "./AtlasFooter";
export { AtlasFrameFooter } from "./AtlasFooter";
import { ART_PORTRAIT_MEDIA, ART_PORTRAIT_SIZES, artPlaceholder, artPortrait } from "./placeholders";
import styles from "./AtlasFrame.module.css";

export type AtlasFrameShellProps = {
  children: ReactNode;
  /** One still picture behind the heading; it fades into the page colour. */
  art?: string;
  /** Focal point of the picture, CSS object-position (default "center 18%"). */
  artPosition?: string;
  /** Rendered element (default <main>). Use "div" when the route already owns <main>. */
  as?: "main" | "div";
  className?: string;
  sceneStyle?: CSSProperties;
  lang?: string;
  id?: string;
  /** Extra attributes for page-level hooks (data-*). */
  dataAttributes?: Record<`data-${string}`, string | boolean | undefined>;
  /** Grouped site footer with optional brand, description and language links. */
  footer?: { legal: ReactNode; links: ReactNode; brand?: ReactNode; description?: ReactNode; language?: ReactNode; motion?: ReactNode } | false;
};

/**
 * The picture behind the heading. Portrait phones get its phone crop (art
 * direction, see artPortrait): the same pixels the box shows, from a file the
 * phone loads at its display size. Server-rendered <picture>; the browser picks
 * one source, nothing is downloaded twice.
 */
function FrameArt({ art, position }: { art: string; position?: string }) {
  const common = { alt: "", fill: true, quality: 50 } as const;
  const { props: wide } = getImageProps({ ...common, src: art, sizes: "100vw", loading: "eager", decoding: "async", fetchPriority: "high", ...artPlaceholder(art) });
  const portrait = artPortrait(art, position);
  // eslint-disable-next-line @next/next/no-img-element -- optimized: getImageProps (same srcset as <Image>)
  if (!portrait) return <img {...wide} alt="" className={styles.art} />;
  const { props: tall } = getImageProps({ ...common, src: portrait.src, sizes: ART_PORTRAIT_SIZES });
  // React preloads a lone <img> in the document head, not one inside <picture>:
  // preload each source for its own screens. <link> elements (React hoists them
  // into <head>), not ReactDOM.preload(): from a server component that becomes a
  // hint in the RSC payload, and every prefetch of this page would download its
  // picture at high priority on whatever page is open.
  return <>
    <link rel="preload" as="image" imageSrcSet={tall.srcSet} imageSizes={tall.sizes} fetchPriority="high" media={ART_PORTRAIT_MEDIA} />
    <link rel="preload" as="image" imageSrcSet={wide.srcSet} imageSizes={wide.sizes} fetchPriority="high" media={`not all and ${ART_PORTRAIT_MEDIA}`} />
    <picture>
      <source media={ART_PORTRAIT_MEDIA} srcSet={tall.srcSet} sizes={tall.sizes} />
      <img {...wide} alt="" className={styles.art} />
    </picture>
  </>;
}

/**
 * Page frame of every inner atlas route: the picture band, the content column
 * and the footer. Pages compose AtlasHero / AtlasSection inside it. The app wraps
 * it as `AtlasFrame` (components/atlas), which resolves section scenes and
 * supplies the legal line.
 */
export function AtlasFrameShell({ children, art, artPosition, as: Element = "main", className, sceneStyle, lang, id, dataAttributes, footer = false }: AtlasFrameShellProps) {
  const locale = lang === "ru" ? "ru" : "en";
  const style = { "--atlas-frame-art-position": artPosition, ...sceneStyle } as CSSProperties;
  // The site footer is the page's contentinfo landmark, so it may not sit inside
  // <main>: a frame that owns <main> keeps the page in it and the footer after it.
  const landmark = Element === "main" && Boolean(footer);
  const Outer = landmark ? "div" : Element;
  return (
    <Outer className={clsx(styles.frame, className)} style={style} lang={lang} id={id} data-atlas-frame data-cookie-notice-space {...dataAttributes}>
      {art ? <div className={styles.scene} aria-hidden="true" data-atlas-scene><FrameArt art={art} position={artPosition} /></div> : null}
      <div className={styles.column}>
        {landmark ? <main>{children}</main> : children}
        {footer ? <AtlasFrameFooter locale={locale} {...footer} /> : null}
      </div>
    </Outer>
  );
}
