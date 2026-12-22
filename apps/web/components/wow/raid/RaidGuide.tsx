import { AtlasFrame, AtlasHero } from "@/components/atlas";
import { AtlasShareButton } from "@gildra/atlas-ui/AtlasShareButton";
import { trail, trailLabel } from "@/lib/routes/registry";
import { RaidBossNav, RaidGuideControls, RaidGuideShell } from "./RaidGuideShell";
import { RaidEncounter } from "./RaidEncounter";
import { RaidRoute } from "./RaidRoute";
import { raidGuideCopy } from "./raidGuideCopy";
import { getRaidGuide } from "./raidGuideData.server";
import { raidPlayers } from "./raidGuideTools.server";
import type { RaidHubSlug } from "./raidHubData";
import type { RaidLocale } from "./raidGuideTypes";
import styles from "./raidGuide.module.css";

/**
 * The one page of every raid: name and choices, the bosses, the chosen boss, the raid map.
 * A raid differs by its data (raidGuideData.server.ts), its picture and its accent.
 */
export function RaidGuide({ raid, locale }: { raid: RaidHubSlug; locale: RaidLocale }) {
  const guide = getRaidGuide(raid);
  const name = guide.name[locale];
  const links = guide.bosses.map((boss) => ({ id: boss.id, name: boss.name[locale], image: boss.image, heroicOnly: boss.heroicOnly }));
  return <AtlasFrame lang={locale} still foot={false} morphKey={`/wow/raids/${raid}`} art={guide.art} artPosition={guide.artPosition} artShade="deep" dataAttributes={{ "data-raid-page": raid }}>
    <RaidGuideShell locale={locale} bosses={links} players={raidPlayers(locale)} accent={guide.accent}>
      <AtlasHero title={name} eyebrow={`${guide.location[locale]} · ${raidGuideCopy[locale].bossCount(links.length)}`}
        breadcrumbs={trail(locale, "raids", { label: name })} breadcrumbsLabel={trailLabel(locale)}
        toolbar={<AtlasShareButton title={name} locale={locale} />} aside={<RaidGuideControls />} />
      {links.length > 1 ? <RaidBossNav map={Boolean(guide.route)} /> : null}
      <div className={styles.encounters} data-raid-encounters>
        {guide.bosses.map((boss) => <RaidEncounter key={boss.id} raid={raid} boss={boss} locale={locale} />)}
      </div>
      {guide.route ? <RaidRoute raid={raid} route={guide.route} bosses={guide.bosses} locale={locale} /> : null}
    </RaidGuideShell>
  </AtlasFrame>;
}
