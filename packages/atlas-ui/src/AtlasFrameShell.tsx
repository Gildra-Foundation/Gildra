import type { CSSProperties, ReactNode } from "react";
import clsx from "clsx";
import { AtlasFrameArt } from "./AtlasFrameArt";
import { AtlasFrameFooter } from "./AtlasFooter";
export { AtlasFrameFooter } from "./AtlasFooter";
import { artPlaceholder, artPortrait } from "./placeholders";
import styles from "./AtlasFrame.module.css";

export type AtlasFrameShellProps = {
  children: ReactNode;
  /** One still picture behind the heading; it fades into the page colour. */
  art?: string;
  /** Part of the picture to keep, CSS `object-position`; "center 18%" unless given. */
  artPosition?: string;
  /** `div` when the page already has its `<main>`. */
  as?: "main" | "div";
  className?: string;
  /** Variables for the frame and its picture. */
  sceneStyle?: CSSProperties;
  /** Language of the page; also of the built-in words of the footer. */
  lang?: string;
  id?: string;
  /** `data-*` attributes of the frame. */
  dataAttributes?: Record<`data-${string}`, string | boolean | undefined>;
  /** What the footer holds, as in `AtlasFrameFooter`; `false` leaves it out. */
  footer?: { legal: ReactNode; links: ReactNode; brand?: ReactNode; description?: ReactNode; language?: ReactNode; motion?: ReactNode } | false;
};

// The app wraps it as `AtlasFrame` (components/atlas), which knows the scenes of the sections and the legal line.
/** The wrapper of a page, once around everything: a still picture behind the heading, one column of content, the footer. `AtlasHero` and the sections go inside. */
export function AtlasFrameShell({ children, art, artPosition, as: Element = "main", className, sceneStyle, lang, id, dataAttributes, footer = false }: AtlasFrameShellProps) {
  const locale = lang === "ru" ? "ru" : "en";
  const style = { "--atlas-frame-art-position": artPosition, ...sceneStyle } as CSSProperties;
  // The site footer is the page's contentinfo landmark, so it may not sit inside
  // <main>: a frame that owns <main> keeps the page in it and the footer after it.
  const landmark = Element === "main" && Boolean(footer);
  const Outer = landmark ? "div" : Element;
  return (
    <Outer className={clsx(styles.frame, className)} style={style} lang={lang} id={id} data-atlas-frame data-cookie-notice-space {...dataAttributes}>
      {art ? <div className={styles.scene} aria-hidden="true" data-atlas-scene><AtlasFrameArt src={art} portrait={artPortrait(art, artPosition)?.src} blurDataURL={artPlaceholder(art).blurDataURL} /></div> : null}
      <div className={styles.column}>
        {landmark ? <main>{children}</main> : children}
        {footer ? <AtlasFrameFooter locale={locale} {...footer} /> : null}
      </div>
    </Outer>
  );
}
