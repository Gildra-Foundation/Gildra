import { RaidGuide } from "./RaidGuide";
import type { RaidLocale } from "./raidGuideTypes";

export function KithixPage({ locale }: { locale: RaidLocale }) {
  return <RaidGuide raid="the-unbinding-of-kithix" locale={locale} />;
}
