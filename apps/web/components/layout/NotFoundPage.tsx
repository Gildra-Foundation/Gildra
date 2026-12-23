import type { Metadata } from "next";
import { AtlasFrame, AtlasHero } from "@/components/atlas";
import { atlasLegal } from "@/components/atlas/AtlasFrame";
import { FooterLanguage } from "@/components/atlas/FooterLanguage";
import { NotFoundActions, NotFoundFooterLanguage, NotFoundFooterLinks, NotFoundLede, NotFoundMotionToggle, NotFoundText, NotFoundTitle } from "./NotFoundCopy";
import { LazyNotFoundSuggestions } from "./LazyNotFoundSuggestions";

export const notFoundMetadata: Metadata = {
  title: "404 — WowArcana",
  robots: { index: false, follow: true },
};

/** 404 on the atlas kit. `locale` is known inside a language tree; without it
 *  (unmatched URLs) the language comes from the URL (see NotFoundCopy). */
export function NotFoundPage({ locale }: { locale?: "en" | "ru" }) {
  return (
    // The 404 of unmatched URLs learns its language only from the URL after hydration: its legal line carries both.
    <AtlasFrame lang={locale} scene="lost" footer={locale ? { links: <NotFoundFooterLinks locale={locale} />, language: <FooterLanguage locale={locale} missing /> } : {
      legal: <NotFoundText en={atlasLegal("en")} ru={atlasLegal("ru")} />,
      language: <NotFoundFooterLanguage />,
      links: <NotFoundFooterLinks />,
      motion: <NotFoundMotionToggle />,
    }}>
      <AtlasHero
        title={<NotFoundTitle locale={locale} />}
        lede={<NotFoundLede locale={locale} />}
        actions={<NotFoundActions locale={locale} />}
      />
      <LazyNotFoundSuggestions />
    </AtlasFrame>
  );
}
