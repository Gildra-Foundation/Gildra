import "@/lib/atlas/placeholders";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { getImageProps } from "next/image";
import clsx from "clsx";
import { artPlaceholder, artPortrait } from "@gildra/atlas-ui/placeholders";
import { AtlasLegalFooter } from "@/components/atlas/AtlasFrame";
import { atlasScenes, type AtlasSceneId } from "@/lib/atlas/scenes";
import { AtlasArrival } from "./AtlasArrival";
import styles from "./ClassicFrame.module.css";
import tokens from "./tokens.module.css";

/** The painting is up to 880 px tall here, so a portrait screen shows a crop of it 0.9 as wide. */
const PORTRAIT_MEDIA = "(max-width: 792px) and (max-aspect-ratio: 99/100)", PORTRAIT_SIZES = "792px";

/** Light of the scene at the foot of the page. */
const horizons: Partial<Record<AtlasSceneId, string>> = { wow: "rgba(220, 170, 90, .18)", articles: "rgba(230, 170, 90, .16)" };

/** The painting behind the top of the page; a phone loads its own crop, nothing is downloaded twice. */
function Painting({ art, position }: { art: string; position: string }) {
  const common = { alt: "", fill: true, quality: 50 } as const;
  const { props: wide } = getImageProps({ ...common, src: art, sizes: "100vw", loading: "eager", decoding: "async", fetchPriority: "high", ...artPlaceholder(art) });
  const portrait = artPortrait(art, position);
  // eslint-disable-next-line @next/next/no-img-element -- optimized: getImageProps (same srcset as <Image>)
  if (!portrait) return <img {...wide} alt="" className={styles.art} />;
  const { props: tall } = getImageProps({ ...common, src: portrait.src, sizes: PORTRAIT_SIZES });
  // <link> elements, not ReactDOM.preload(): that one would also preload on every prefetch of this page.
  return <>
    <link rel="preload" as="image" imageSrcSet={tall.srcSet} imageSizes={tall.sizes} fetchPriority="high" media={PORTRAIT_MEDIA} />
    <link rel="preload" as="image" imageSrcSet={wide.srcSet} imageSizes={wide.sizes} fetchPriority="high" media={`not all and ${PORTRAIT_MEDIA}`} />
    <picture>
      <source media={PORTRAIT_MEDIA} srcSet={tall.srcSet} sizes={tall.sizes} />
      <img {...wide} alt="" className={styles.art} />
    </picture>
  </>;
}

type Props = {
  lang: "en" | "ru";
  children: ReactNode;
  /** The scene behind the top of the page (lib/atlas/scenes.ts). */
  scene: AtlasSceneId;
  /** A painting with markup of its own instead of the scene's. */
  painting?: ReactNode;
  className?: string;
  dataAttributes?: Record<`data-${string}`, string | boolean | undefined>;
  /** Parts of the site footer to replace. */
  footer?: Omit<ComponentProps<typeof AtlasLegalFooter>, "lang">;
};

/**
 * The painted frame of the pages the owner keeps in their classic look: the home page, the professions
 * hub and the Forever hub. It carries the classic values of the theme tokens, so nothing outside changes.
 */
export function ClassicFrame({ lang, children, scene, painting, className, dataAttributes, footer }: Props) {
  const { art, position } = atlasScenes[scene];
  return (
    <div className={clsx(tokens.classic, styles.frame, className)} lang={lang} data-atlas-frame data-cookie-notice-space {...dataAttributes}
      style={{ "--atlas-frame-horizon": horizons[scene], "--atlas-frame-art-position": position } as CSSProperties}>
      <div className={styles.atmosphere} aria-hidden="true">
        <div className={styles.scene} data-atlas-scene>
          {painting ? <div className={styles.artLayer}>{painting}</div> : <Painting art={art} position={position} />}
          <span className={styles.embers} />
        </div>
      </div>
      {/* The horizon at the foot: the scene's light, mist, a seal of runes and sparks (CSS only). */}
      <div className={styles.foot} aria-hidden="true">
        <span className={styles.footMist} />
        <span className={styles.footSeal} />
        <span className={styles.footEmbers} />
      </div>
      <AtlasArrival />
      <div className={styles.column}>
        <main>{children}</main>
        <AtlasLegalFooter lang={lang} {...footer} />
      </div>
    </div>
  );
}
