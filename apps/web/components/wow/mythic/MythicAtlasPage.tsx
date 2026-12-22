import { CompsIcon, LeaderboardIcon, MetaIcon, RaidsIcon } from "@gildra/atlas-ui/icons/sections";
import { DamageIcon, RouteIcon } from "@gildra/atlas-ui/icons/game";
import { AtlasFrame, AtlasHero } from "@/components/atlas";
import { RelatedLinks } from "@/components/wow/shared/RelatedLinks";
import hub from "@/components/wow/shared/instanceCard/instanceCard.module.css";
import { trail } from "@/lib/routes/registry";
import { DungeonCardGrid } from "./DungeonCardGrid";
import { mythicAtlasCopy } from "./mythicAtlasCopy";

/** /wow/mythic-plus: every dungeon of the season with its timers, then the doors to the other Mythic+ pages. */
export function MythicAtlasPage({ locale }: { locale: "ru" | "en" }) {
  const copy = mythicAtlasCopy[locale];
  const base = `${locale === "ru" ? "/ru" : ""}/wow`;
  return (
    <AtlasFrame lang={locale} className={hub.hub} art="/assets/wow/mythic/hub/gateway.webp" artPosition="center 30%" dataAttributes={{ "data-mythic-hub": true }}>
      <AtlasHero breadcrumbs={trail(locale, "mythicPlus")} breadcrumbsLabel={copy.breadcrumbsLabel} eyebrow={copy.eyebrow} title={copy.title} lede={copy.lede} />
      <DungeonCardGrid locale={locale} hrefBase="/wow/mythic-plus/midnight-season-2" />
      <RelatedLinks label={copy.links} links={[
        { href: `${base}/mythic-plus/meta`, label: copy.meta, icon: <MetaIcon /> },
        { href: `${base}/mythic-plus/leaderboard`, label: copy.leaderboard, icon: <LeaderboardIcon /> },
        { href: `${base}/mythic-plus/comps`, label: copy.comps, icon: <CompsIcon /> },
        { href: `${base}/mythic-plus/routes`, label: copy.routes, icon: <RouteIcon /> },
        { href: `${base}/mythic-plus/stats`, label: copy.stats, icon: <DamageIcon /> },
        { href: `${base}/midnight/season-2`, label: copy.seasonHub, icon: <RaidsIcon /> },
      ]} />
    </AtlasFrame>
  );
}
