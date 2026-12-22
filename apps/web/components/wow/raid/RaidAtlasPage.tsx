import { MapPin } from "lucide-react";
import { BossIcon } from "@gildra/atlas-ui/icons/game";
import { CompsIcon, LairsIcon, TierListIcon } from "@gildra/atlas-ui/icons/sections";
import { AtlasFrame, AtlasHero, AtlasSection } from "@/components/atlas";
import { RelatedLinks } from "@/components/wow/shared/RelatedLinks";
import { AtlasInstanceCard, AtlasInstanceLinks } from "@gildra/atlas-ui/AtlasInstanceCard";
import { instanceFrame } from "@/components/wow/shared/frames/paintedFrames";
import hub from "@/components/wow/shared/instanceCard/instanceHub.module.css";
import { trail } from "@/lib/routes/registry";
import { raidAtlasCopy } from "./raidAtlasCopy";
import { raidCardThemes } from "./raidCardThemes";
import { raidHubEntries, type RaidHubEntry, type RaidHubLocale } from "./raidHubData";

/** /wow/raids: the raids of the season first, the earlier ones below, every boss a link. */
export function RaidAtlasPage({ locale }: { locale: RaidHubLocale }) {
  const copy = raidAtlasCopy[locale];
  const prefix = locale === "ru" ? "/ru" : "";
  const raids = (section: "current" | "archive") => raidHubEntries.filter((raid) => raid.section === section).sort((a, b) => b.bosses.length - a.bosses.length);
  const [first, ...rest] = raids("archive");
  const card = (raid: RaidHubEntry, layout: "row" | "tile", columns: 1 | 2 | 3) => {
        const href = `${prefix}/wow/raids/${raid.slug}`;
        return (
          <AtlasInstanceCard
            key={raid.slug}
            layout={layout}
            href={href}
            title={raid.names[locale]}
            image={raid.artwork}
            alt={raid.names[locale]}
            // The painting has a transparent strip along its top edge.
            imageZoom={raid.slug === "march-on-queldanas" ? 1.2 : undefined}
            priority={raid.section === "current"}
            sizes="(max-width: 640px) 136px, (max-width: 1100px) 46vw, 420px"
            frame={instanceFrame(raid.material)}
            accent={raidCardThemes[raid.material].accent}
            data={{ "data-hub-raid-card": raid.slug, "data-testid": raid.slug === "sporefall" ? "sporefall-identity-card" : undefined }}
            meta={<>
              {raid.location ? <span><MapPin aria-hidden="true" />{raid.location[locale]}</span> : null}
              <span><BossIcon />{copy.bossCount(raid.bosses.length)}</span>
            </>}
            text={raid.section === "current" && raid.bosses.length < 2 ? raid.descriptions?.[locale] : undefined}
          >
            {raid.bosses.length > 1 || raid.bosses[0].artwork ? <AtlasInstanceLinks ordered columns={columns} label={copy.bossesLabel} items={raid.bosses.map((boss) => ({
              href: `${href}#${boss.anchor ?? `boss=${boss.slug}`}`,
              label: boss.names[locale],
              art: boss.artwork,
              image: boss.portrait,
              data: { "data-hub-boss-link": `${raid.slug}/${boss.slug}` },
            }))} /> : null}
          </AtlasInstanceCard>
        );
  };
  return (
    <AtlasFrame lang={locale} className={hub.hub} scene="raids" dataAttributes={{ "data-raid-hub": true }}>
      <AtlasHero breadcrumbs={trail(locale, "raids")} breadcrumbsLabel={copy.breadcrumbsLabel} eyebrow={copy.eyebrow} title={copy.title} lede={copy.lede} />
      <AtlasSection id="current" title={copy.currentTitle}>
        <div className={hub.lead} data-pair="">{raids("current").map((raid) => card(raid, "row", 2))}</div>
      </AtlasSection>
      <AtlasSection id="archive" title={copy.archiveTitle}>
        <div className={hub.lead}>{card(first, "row", 3)}</div>
        <div className={hub.trio}>{rest.map((raid) => card(raid, "tile", raid.bosses.length > 1 ? 2 : 1))}</div>
      </AtlasSection>
      <RelatedLinks label={copy.links} links={[
        { href: `${prefix}/wow/raids/composition`, label: copy.composition, icon: <CompsIcon /> },
        { href: `${prefix}/tier-lists/raid`, label: copy.tierList, icon: <TierListIcon /> },
        { href: `${prefix}/wow/lairs`, label: copy.lairs, icon: <LairsIcon /> },
      ]} />
    </AtlasFrame>
  );
}
