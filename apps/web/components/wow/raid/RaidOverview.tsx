import type { RaidDefinition } from "@/lib/data/wow/raid/midnightRaidData";
import { RaidGuide } from "./RaidGuide";
import type { RaidLocale } from "./raidGuideTypes";

/** The raids whose names and bosses come from midnightRaidData. */
export function RaidOverview({ raid, locale }: { raid: RaidDefinition; locale: RaidLocale }) {
  return <RaidGuide raid={raid.slug} locale={locale} />;
}
