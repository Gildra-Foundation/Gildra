import { wowSourceName } from "@/lib/wow/sourceLocale";
import { Clock3, Skull } from "lucide-react";
import { SeasonCatalog, CardProgress } from "./SeasonCatalog";
import { getMythicSourceReview } from "@/lib/data/wow/mythicReviews.server";
import { pullMapModel } from "./pullMapModel";
import { dungeonRoutes, dungeonSlugs } from "@/lib/data/wow/mythic/dungeonRoutes";
import { dungeonCardScene } from "@/lib/wow/dungeonArtDirection";
import { mythicHubThemes, mythicHubMaterialCopy } from "./hub/mythicHubThemes";
import { PaintedCard } from "./PaintedCard";
import { dungeonLocationEn, mythicAtlasCopy } from "./mythicAtlasCopy";
import { formatHubTimer } from "./mythicHubTimers";
import cardStyles from "./dungeonCardGrid.module.css";

/** Painted cards of the season's dungeons (picture + plaque); `hrefBase` is the route prefix without /ru. */
export function DungeonCardGrid({
  locale,
  hrefBase,
  priority = true,
}: {
  locale: "ru" | "en";
  hrefBase: string;
  priority?: boolean;
}) {
  const copy = mythicAtlasCopy[locale];
  const prefix = locale === "ru" ? "/ru" : "";
  const entries = dungeonSlugs.map((slug) => {
    const d = dungeonRoutes[slug];
    return {
      slug,
      name: wowSourceName(d.name, locale, d.nameRu),
      alias: d.name + " " + d.nameRu,
      href: prefix + hrefBase + "/" + slug,
      total: pullMapModel(getMythicSourceReview(slug).mdt).pulls.length,
    };
  });
  return (
    <SeasonCatalog entries={entries} locale={locale}>
      {dungeonSlugs.map((slug, index) => {
        const dungeon = dungeonRoutes[slug];
        const bosses = dungeon.stops.filter((stop) => stop.kind === "boss");
        const name = wowSourceName(dungeon.name, locale, dungeon.nameRu);
        return (
          <PaintedCard
            key={slug}
            kit={slug}
            id={`mythic-hub-${slug}`}
            href={`${prefix}${hrefBase}/${slug}`}
            scene={dungeonCardScene(slug)}
            priority={priority && index < 2}
            location={locale === "ru" ? dungeon.location : dungeonLocationEn[dungeon.location]}
            title={name}
            facts={
              <>
                <span className={cardStyles.timer} data-hub-card-timer>
                  <Clock3 aria-hidden="true" />
                  <span className={cardStyles.srOnly}>{copy.timer}: </span>
                  <time dateTime={`PT${dungeon.timerSeconds}S`}>{formatHubTimer(dungeon.timerSeconds)}</time>
                </span>
                <span>
                  <Skull aria-hidden="true" />
                  {copy.bossCount(bosses.length)}
                </span>
                <CardProgress entry={entries[index]} locale={locale} />
              </>
            }
            description={mythicHubThemes[slug].description[locale]}
            action={copy.open}
            actionLabel={name}
            source={{ href: dungeon.guideUrl, label: mythicHubMaterialCopy[locale].source }}
            cardData={{ "data-hub-dungeon-card": slug }}
          />
        );
      })}
    </SeasonCatalog>
  );
}
