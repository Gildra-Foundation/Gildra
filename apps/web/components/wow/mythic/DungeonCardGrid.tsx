import { BossIcon } from "@gildra/atlas-ui/icons/game";
import { AtlasInstanceCard } from "@gildra/atlas-ui/AtlasInstanceCard";
import { instanceFrame } from "@/components/wow/shared/frames/paintedFrames";
import { dungeonRoutes, dungeonSlugs } from "@/lib/data/wow/mythic/dungeonRoutes";
import { getMythicSourceReview } from "@/lib/data/wow/mythicReviews.server";
import { dungeonArtDirections, dungeonCardScene } from "@/lib/wow/dungeonArtDirection";
import { wowSourceName } from "@/lib/wow/sourceLocale";
import { CardProgress, SeasonCatalog } from "./SeasonCatalog";
import { SeasonEntrance, SeasonStar } from "./SeasonEntrance";
import { dungeonLocationEn, mythicAtlasCopy } from "./mythicAtlasCopy";
import { formatHubTimer, keyCutoffs } from "./mythicHubTimers";
import { pullMapModel } from "./pullMapModel";
import styles from "./dungeonCardGrid.module.css";

/** The season's dungeons as compact cards; `hrefBase` is the route prefix without /ru. */
export function DungeonCardGrid({ locale, hrefBase }: { locale: "ru" | "en"; hrefBase: string }) {
  const copy = mythicAtlasCopy[locale];
  const prefix = locale === "ru" ? "/ru" : "";
  const entries = dungeonSlugs.map((slug) => ({
    slug,
    name: wowSourceName(dungeonRoutes[slug].name, locale, dungeonRoutes[slug].nameRu),
    href: `${prefix}${hrefBase}/${slug}`,
    total: pullMapModel(getMythicSourceReview(slug).mdt).pulls.length,
  }));
  return (
    <SeasonCatalog entries={entries} locale={locale}>
      {entries.map((entry, index) => {
        const { slug, name, href } = entry;
        const dungeon = dungeonRoutes[slug];
        const bosses = dungeon.stops.filter((stop) => stop.kind === "boss").length;
        return (
          <AtlasInstanceCard
            key={slug}
            href={href}
            title={name}
            image={dungeonCardScene(slug)}
            alt={name}
            priority={index < 1}
            frame={instanceFrame(slug)}
            accent={dungeonArtDirections[slug].accent}
            data={{ "data-hub-dungeon-card": slug }}
            corner={<SeasonStar slug={slug} name={name} locale={locale} />}
            meta={<>
              <SeasonEntrance slug={slug} name={name} locale={locale} place={locale === "ru" ? dungeon.location : dungeonLocationEn[dungeon.location]} />
              <span><BossIcon />{copy.bossCount(bosses)}</span>
              <CardProgress entry={entry} locale={locale} />
            </>}
          >
            <dl className={styles.timers} data-hub-card-timer>
              {keyCutoffs(dungeon.timerSeconds).map(({ chests, seconds }) => (
                <div key={chests}>
                  <dt>+{chests}</dt>
                  <dd><time dateTime={`PT${seconds}S`}>{formatHubTimer(seconds)}</time></dd>
                </div>
              ))}
            </dl>
          </AtlasInstanceCard>
        );
      })}
    </SeasonCatalog>
  );
}
