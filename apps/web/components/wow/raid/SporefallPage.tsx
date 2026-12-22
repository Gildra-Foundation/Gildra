import { RaidGuide } from "./RaidGuide";
import type { RaidLocale } from "./raidGuideTypes";

export function SporefallPage({ locale }: { locale: RaidLocale }) {
  return <RaidGuide raid="sporefall" locale={locale} />;
}
