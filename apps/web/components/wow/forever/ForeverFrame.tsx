import type { ReactNode } from "react";
import { AtlasFrame } from "@/components/atlas";
import { FooterNavigation } from "@/components/atlas/FooterNavigation";
import type { Lang } from "@/lib/i18n-paths";
import { dungeonAccentStyle } from "./dungeonThemes";
import { ForeverLanguageLinks } from "./ForeverLanguageLinks";
import { foreverScenes, type ForeverPageId } from "./shared/foreverScenes";
import styles from "./shared/forever.module.css";

type Props = {
  lang: Lang;
  children: ReactNode;
  /** The page of the section: it picks the still picture behind the heading (shared/foreverScenes.ts). */
  page?: ForeverPageId;
  /** The painting of one entity (a dungeon, a raid) behind its heading instead of the section's. */
  art?: string;
  artPosition?: string;
  /** The open dungeon or raid: its accent colours the page. */
  dungeon?: string;
  className?: string;
};

/** The site frame of every Forever page: one still picture behind the heading and the shared footer; the footer language links keep the open dungeon and floor. */
export function ForeverFrame({ lang, children, page = "hub", art, artPosition, dungeon, className }: Props) {
  return <AtlasFrame lang={lang} scene={foreverScenes[page]} art={art} artPosition={artPosition}
    sceneStyle={dungeon ? dungeonAccentStyle(dungeon) : undefined}
    className={className ? `${styles.page} ${className}` : styles.page} dataAttributes={{ "data-forever": "page", "data-forever-dungeon": dungeon }}
    footer={{ links: <FooterNavigation locale={lang} forever />, language: <ForeverLanguageLinks lang={lang} /> }}>
    {children}
  </AtlasFrame>;
}
