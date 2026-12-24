import "@/lib/atlas/placeholders";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import clsx from "clsx";
import { AtlasFrameArt } from "@gildra/atlas-ui/AtlasFrameArt";
import { artPlaceholder, artPortrait } from "@gildra/atlas-ui/placeholders";
import { AtlasLegalFooter } from "@/components/atlas/AtlasFrame";
import { atlasScenes, type AtlasSceneId } from "@/lib/atlas/scenes";
import { AtlasArrival } from "./AtlasArrival";
import styles from "./ClassicFrame.module.css";
import tokens from "./tokens.module.css";

/** The painting is up to 880 px tall here, so a portrait screen shows a crop of it 0.9 as wide. */
const PORTRAIT_MEDIA = "(max-width: 792px) and (max-aspect-ratio: 99/100)", PORTRAIT_SIZES = "792px";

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
      style={{ "--atlas-frame-art-position": position } as CSSProperties}>
      <div className={styles.atmosphere} aria-hidden="true" data-atlas-scene>
        <div className={styles.scene}>
          {painting ? <div className={styles.artLayer}>{painting}</div> : <AtlasFrameArt src={art} portrait={artPortrait(art, position)?.src} blurDataURL={artPlaceholder(art).blurDataURL}
            className={styles.art} portraitMedia={PORTRAIT_MEDIA} portraitSizes={PORTRAIT_SIZES} />}
          <span className={styles.embers} />
        </div>
      </div>
      <AtlasArrival />
      <div className={styles.column}>
        <main>{children}</main>
        <AtlasLegalFooter lang={lang} {...footer} />
      </div>
    </div>
  );
}
