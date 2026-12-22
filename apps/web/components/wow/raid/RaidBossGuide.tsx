import type { RaidBoss, RaidDefinition } from "@/lib/data/wow/raid/midnightRaidData";
import { RaidGuide } from "./RaidGuide";
import type { RaidLocale } from "./raidGuideTypes";

/** A boss's own address opens the raid's guide; its route redirects to `#boss=<slug>` before this renders. */
export function RaidBossGuide({ raid, locale }: { raid: RaidDefinition; boss: RaidBoss; locale: RaidLocale }) {
  return <RaidGuide raid={raid.slug} locale={locale} />;
}
