import { CompsIcon, MetaIcon, TierListIcon } from "@gildra/atlas-ui/icons/sections";
import { ExternalLink } from "lucide-react";
import { AtlasFillGrid, AtlasFrame, AtlasHero, AtlasSection } from "@/components/atlas";
import { RelatedLinks } from "@/components/wow/shared/RelatedLinks";
import { InstanceCard, InstanceLinks } from "@/components/wow/shared/instanceCard/InstanceCard";
import { raidCardThemes, raidHubEntries } from "@/components/wow/shared/instanceCard/seasonRaids";
import { instanceFrame } from "@/components/wow/shared/frames/paintedFrames";
import hub from "@/components/wow/shared/instanceCard/instanceCard.module.css";
import { midnightLairEncounters } from "@/lib/data/wow";
import { dungeonRoutes, dungeonSlugs } from "@/lib/data/wow/mythic/dungeonRoutes";
import { getBoss } from "@/lib/lairs";
import { trail } from "@/lib/routes/registry";
import { wowSourceName } from "@/lib/wow/sourceLocale";
import { formatHubTimer } from "./mythicHubTimers";
import { seasonTwoHubCopy } from "./seasonTwoHubCopy";

const OFFICIAL_SEASON_SOURCE = "https://worldofwarcraft.blizzard.com/en-us/news/24294369/midnight-season-2-is-now-live";

/** Season 2 overview: the raids, the dungeons and the lairs of the season, every boss and dungeon one click away. */
export function SeasonTwoHub({ locale }: { locale: "ru" | "en" }) {
  const copy = seasonTwoHubCopy[locale];
  const prefix = locale === "ru" ? "/ru" : "";
  const raids = raidHubEntries.filter((raid) => raid.section === "current").sort((a, b) => b.bosses.length - a.bosses.length);
  const lairs = midnightLairEncounters.flatMap(({ slug }) => getBoss(slug, locale) ?? []);
  const raidCard = (raid: (typeof raids)[number], layout: "tile" | "row" = "tile") => {
    const href = `${prefix}/wow/raids/${raid.slug}`;
    return (
      <InstanceCard key={raid.slug} layout={layout} href={href} title={raid.names[locale]} image={raid.artwork} alt={raid.names[locale]} frame={instanceFrame(raid.material)} accent={raidCardThemes[raid.material].accent}
        meta={<span>{copy.raid}</span>} text={raid.bosses.length < 3 ? raid.descriptions?.[locale] : undefined}>
        <InstanceLinks ordered label={copy.bosses} items={raid.bosses.map((boss) => ({ href: `${href}#${boss.anchor ?? `boss=${boss.slug}`}`, label: boss.names[locale] }))} />
      </InstanceCard>
    );
  };
  return (
    <AtlasFrame lang={locale} className={hub.hub} art="/assets/wow/loading/season-2-quel-danas-20261106.webp" artPosition="70% 40%">
      <AtlasHero breadcrumbs={trail(locale, "season2")} breadcrumbsLabel={copy.breadcrumbs} title={copy.title} lede={copy.lede} />
      <AtlasSection id="activities" title={copy.listTitle}>
        <AtlasFillGrid min={254} max={3}>
          <InstanceCard href={`${prefix}/wow/mythic-plus`} title={copy.dungeons} image="/assets/wow/mythic/hub/gateway.webp" meta={<span>{copy.timers}</span>} priority>
            <InstanceLinks label={copy.dungeons} items={dungeonSlugs.map((slug) => ({
              href: `${prefix}/wow/mythic-plus/midnight-season-2/${slug}`,
              label: wowSourceName(dungeonRoutes[slug].name, locale, dungeonRoutes[slug].nameRu),
              aside: formatHubTimer(dungeonRoutes[slug].timerSeconds),
            }))} />
          </InstanceCard>
          {raidCard(raids[0])}
          <div className={hub.stack}>
            {raids.slice(1).map((raid) => raidCard(raid, "row"))}
            <InstanceCard layout="row" href={`${prefix}/wow/lairs`} title={copy.lairsTitle} image={lairs[0].portrait} imagePosition="center 24%" alt={lairs[0].name} meta={<span>{copy.lairs}</span>}>
              <InstanceLinks label={copy.lairs} items={lairs.map((boss) => ({ href: `${prefix}/wow/lairs/${boss.slug}`, label: boss.name }))} />
            </InstanceCard>
          </div>
        </AtlasFillGrid>
      </AtlasSection>
      <div id="prey">
        <RelatedLinks label={copy.links} links={[
          { href: `${prefix}/wow/mythic-plus/meta`, label: copy.meta, icon: <MetaIcon /> },
          { href: `${prefix}/tier-lists/raid`, label: copy.raidTier, icon: <TierListIcon /> },
          { href: `${prefix}/tier-lists`, label: copy.mythicTier, icon: <TierListIcon /> },
          { href: `${prefix}/wow/raids/composition`, label: copy.composition, icon: <CompsIcon /> },
          { href: OFFICIAL_SEASON_SOURCE, label: copy.prey, icon: <ExternalLink aria-hidden="true" /> },
        ]} />
      </div>
    </AtlasFrame>
  );
}
