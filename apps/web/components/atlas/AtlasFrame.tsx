import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";
import { AtlasFrameFooter, AtlasFrameShell } from "@gildra/atlas-ui";
import { atlasScenes, type AtlasScene, type AtlasSceneId } from "@/lib/atlas/scenes";
import { GildraCrest } from "@/components/brand/GildraCrest";
import styles from "./AtlasFrame.module.css";
import { FooterNavigation } from "./FooterNavigation";
import { FooterLanguage } from "./FooterLanguage";

type ShellProps = ComponentProps<typeof AtlasFrameShell>;

export type AtlasFrameProps = Omit<ShellProps, "footer"> & {
  /** Section picture from lib/atlas/scenes.ts; explicit `art` and `artPosition` override it. */
  scene?: AtlasSceneId;
  /** Site footer under the content: grouped links, brand, language and motion controls, legal notice.
   *  An object replaces some of its parts (the 404 links its languages to the hubs; the 404 of unmatched URLs picks its language on the client). */
  footer?: boolean | { legal?: ReactNode; links?: ReactNode; language?: ReactNode; motion?: ReactNode };
};

/** The site's one legal line (Blizzard trademark notice) in a language: one short sentence pair. */
const LEGAL = {
  en: "World of Warcraft® is a registered trademark of Blizzard Entertainment, Inc. WowArcana is an unofficial fan site, not affiliated with Blizzard.",
  ru: "World of Warcraft® — зарегистрированный товарный знак Blizzard Entertainment, Inc. WowArcana — неофициальный фанатский сайт, не связанный с Blizzard.",
} as const;
export const atlasLegal = (locale: "en" | "ru") => LEGAL[locale];

const footerParts = (locale: "en" | "ru") => ({
  brand: <Link href={locale === "ru" ? "/ru" : "/"} prefetch={false} className={styles.seal} aria-label="WowArcana"><GildraCrest height={28} className={styles.crest} /><span>WowArcana</span></Link>,
  legal: atlasLegal(locale),
  links: <FooterNavigation locale={locale} />,
  language: <FooterLanguage locale={locale} />,
});

/** The site footer on its own, for a page with a frame of its own (the full-bleed story reader, the classic hubs); an object replaces some of its parts. */
export function AtlasLegalFooter({ lang, ...parts }: { lang: "en" | "ru" } & Exclude<AtlasFrameProps["footer"], boolean | undefined>) {
  return <AtlasFrameFooter locale={lang} {...footerParts(lang)} {...parts} />;
}

/**
 * The app's page frame: the kit's AtlasFrameShell (@gildra/atlas-ui) with the
 * site's section pictures (lib/atlas/scenes.ts), footer and legal line.
 */
export function AtlasFrame({ scene, art, artPosition, footer = true, lang, ...rest }: AtlasFrameProps) {
  const preset: Partial<AtlasScene> = scene ? atlasScenes[scene] : {};
  const locale = lang === "ru" ? "ru" : "en";
  return (
    <AtlasFrameShell
      {...rest}
      lang={lang}
      art={art ?? preset.art}
      artPosition={artPosition ?? preset.position}
      footer={footer ? { ...footerParts(locale), ...(typeof footer === "object" ? footer : {}) } : false}
    />
  );
}
