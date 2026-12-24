import type { Metadata } from "next";
import { AtlasFrame, AtlasHero } from "@/components/atlas";
import { FooterLanguage } from "@/components/atlas/FooterLanguage";
import type { Lang } from "@/lib/i18n-paths";
import { NotFoundActions, NotFoundFooterLinks } from "./NotFoundActions";
import { LazyNotFoundSuggestions } from "./LazyNotFoundSuggestions";
import { notFoundCopy } from "./notFoundCopy";

export const notFoundMetadata = (locale: Lang): Metadata => ({
  title: `${notFoundCopy[locale].title} — WowArcana`,
  robots: { index: false, follow: true },
});

export function NotFoundPage({ locale }: { locale: Lang }) {
  return (
    <AtlasFrame lang={locale} scene="lost" footer={{ links: <NotFoundFooterLinks locale={locale} />, language: <FooterLanguage locale={locale} missing /> }}>
      <AtlasHero title={notFoundCopy[locale].title} lede={notFoundCopy[locale].lede} actions={<NotFoundActions locale={locale} />} />
      <LazyNotFoundSuggestions />
    </AtlasFrame>
  );
}
