import { RaidGuide } from "./RaidGuide";
import type { RaidLocale } from "./raidGuideTypes";

export function QueldanasPage({ locale }: { locale: RaidLocale }) {
  return <RaidGuide raid="march-on-queldanas" locale={locale} />;
}
