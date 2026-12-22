import { RaidGuide } from "./RaidGuide";
import type { RaidLocale } from "./raidGuideTypes";

export function VenomousGuidePage({ locale }: { locale: RaidLocale }) {
  return <RaidGuide raid="venomous-abyss" locale={locale} />;
}
