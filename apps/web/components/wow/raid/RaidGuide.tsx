import { AtlasFrame, AtlasHero } from "@/components/atlas";
import { AtlasRelatedLinks } from "@gildra/atlas-ui/AtlasRelatedLinks";
import { AtlasShareButton } from "@gildra/atlas-ui/AtlasShareButton";
import { CompsIcon, TierListIcon } from "@gildra/atlas-ui/icons/sections";
import { p } from "@/lib/i18n-paths";
import { trail, trailLabel } from "@/lib/routes/registry";
import { RaidBossNav, RaidGuideControls, RaidGuideShell } from "./RaidGuideShell";
import { RaidEncounter } from "./RaidEncounter";
import { RaidRoute, RaidTrash } from "./RaidRoute";
import { raidGuideCopy } from "./raidGuideCopy";
import { getRaidGuide } from "./raidGuideData.server";
import { raidPlayers } from "./raidGuideTools.server";
import { raidHubEntries, type RaidHubSlug } from "@/lib/data/wow/raid/raidHubData";
import type { RaidLocale } from "./raidGuideTypes";
import styles from "./raidGuide.module.css";

/**
 * The one page of every raid: the map with its bosses, the chosen boss, the enemies between the bosses.
 * A raid differs by its data (raidGuideData.server.ts), its picture and its accent.
 */
export function RaidGuide({ raid, locale }: { raid: RaidHubSlug; locale: RaidLocale }) {
  const guide = getRaidGuide(raid);
  const t = raidGuideCopy[locale];
  const name = guide.name[locale];
  const links = guide.bosses.map((boss) => ({ id: boss.id, name: boss.name[locale], image: boss.image, heroicOnly: boss.heroicOnly }));
  return <AtlasFrame lang={locale} art={guide.art} artPosition={guide.artPosition} dataAttributes={{ "data-raid-page": raid }}>
    <RaidGuideShell locale={locale} bosses={links} players={raidPlayers(locale)} accent={guide.accent} raid={raid}>
      <AtlasHero title={name} eyebrow={`${guide.location[locale]} · ${t.bossCount(links.length)}`}
        breadcrumbs={trail(locale, "raids", { label: name })} breadcrumbsLabel={trailLabel(locale)}
        toolbar={<AtlasShareButton title={name} locale={locale} />} />
      {guide.route ? <RaidRoute raid={raid} route={guide.route} bosses={guide.bosses} locale={locale} /> : null}
      <div className={styles.encounters} data-raid-encounters>
        {links.length > 1 ? <RaidBossNav map={Boolean(guide.route)} /> : null}
        <RaidGuideControls />
        {guide.bosses.map((boss) => <RaidEncounter key={boss.id} raid={raid} boss={boss} locale={locale} />)}
      </div>
      {guide.route ? <RaidTrash route={guide.route} bosses={guide.bosses} locale={locale} /> : null}
    </RaidGuideShell>
    <AtlasRelatedLinks className={styles.related} label={t.related} links={[
      ...raidHubEntries.filter((entry) => entry.slug !== raid).map((entry) => ({ href: p(locale, `/wow/raids/${entry.slug}`), label: entry.names[locale] })),
      { href: p(locale, "/wow/raids/composition"), label: t.composition, icon: <CompsIcon /> },
      { href: p(locale, "/tier-lists/raid"), label: t.tierList, icon: <TierListIcon /> },
    ]} />
  </AtlasFrame>;
}
