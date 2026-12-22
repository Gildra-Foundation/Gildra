import { RaidGuide } from "./RaidGuide";
import type { RaidLocale } from "./raidGuideTypes";

export function DreamriftPage({ locale }: { locale: RaidLocale }) {
  return <RaidGuide raid="the-dreamrift" locale={locale} />;
}
