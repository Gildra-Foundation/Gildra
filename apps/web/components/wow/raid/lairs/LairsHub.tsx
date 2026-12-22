import { MapPin } from "lucide-react";
import { AtlasFillGrid, AtlasFrame, AtlasHero, AtlasSection, AtlasTable } from "@/components/atlas";
import { AtlasInstanceCard } from "@gildra/atlas-ui/AtlasInstanceCard";
import { instanceFrame } from "@/components/wow/shared/frames/paintedFrames";
import hub from "@/components/wow/shared/instanceCard/instanceHub.module.css";
import { midnightLairEncounters } from "@/lib/data/wow";
import { getBoss, type Boss } from "@/lib/lairs";
import { trail } from "@/lib/routes/registry";
import { capital, lairsCopy, type LairsLocale } from "./lairsCopy";
import styles from "./lairs.module.css";

/** /wow/lairs: the lair of the season, the world bosses, and what each of them pays per week. */
export function LairsHub({ locale = "ru" }: { locale?: LairsLocale }) {
  const copy = lairsCopy[locale];
  const base = `${locale === "ru" ? "/ru" : ""}/wow/lairs`;
  const of = (kind: string) => midnightLairEncounters.filter((encounter) => encounter.kind === kind)
    .map((encounter) => getBoss(encounter.slug, locale)).filter((boss): boss is Boss => Boolean(boss));
  const [lair] = of("lair");
  const worldBosses = of("world-boss");
  const [world] = worldBosses;
  const zone = (boss: Boss) => <span><MapPin aria-hidden="true" />{boss.zone}</span>;
  return (
    <AtlasFrame lang={locale} className={hub.hub} scene="lairs" dataAttributes={{ "data-lairs-root": true }}>
      <AtlasHero breadcrumbs={trail(locale, "lairs")} breadcrumbsLabel={copy.breadcrumbsLabel} eyebrow={copy.eyebrow} title={copy.title} />

      {lair ? (
        <AtlasSection id="lair" title={copy.lairSection}>
          <AtlasInstanceCard layout="row" href={`${base}/${lair.slug}`} title={lair.name} image={lair.portrait} imagePosition="center 30%" alt={lair.name} priority frame={instanceFrame("altar-of-fangs")}
            sizes="(max-width: 640px) 200px, 480px" meta={zone(lair)} text={lair.summary}>
            <ul className={styles.difficulties} aria-label={copy.difficultyTitle}>
              {lair.difficulties.map((difficulty) => (
                <li key={difficulty.name}><strong>{capital(difficulty.name)}</strong><span>{difficulty.reward}</span><small>{difficulty.group}</small></li>
              ))}
            </ul>
          </AtlasInstanceCard>
        </AtlasSection>
      ) : null}

      <AtlasSection id="world-bosses" title={copy.worldSection} description={world?.difficulties[0]?.note}>
        <AtlasFillGrid min={240} max={4}>
          {worldBosses.map((boss) => (
            <AtlasInstanceCard key={boss.slug} className={styles.world} imageZoom={1.36} href={`${base}/${boss.slug}`} title={boss.name} image={boss.portrait} imagePosition="center 24%" alt={boss.name} meta={zone(boss)} text={boss.summary} />
          ))}
        </AtlasFillGrid>
      </AtlasSection>

      {lair && world ? (
        <AtlasSection id="rewards" title={copy.rewardsSection}>
          <AtlasTable
            label={copy.rewardsSection}
            layout="cards"
            rows={[{ name: copy.lairBadge, boss: lair }, { name: copy.worldBadge, boss: world }]}
            rowKey={(row) => row.name}
            columns={[
              { key: "name", header: copy.activity, rowHeader: true, cell: (row) => row.name },
              { key: "access", header: copy.access, cell: ({ boss }) => boss.farm.access },
              { key: "reset", header: copy.reset, cell: ({ boss }) => boss.reset },
              { key: "lockout", header: copy.lockout, cell: ({ boss }) => boss.farm.lockout },
              { key: "best", header: copy.bestReward, cell: ({ boss }) => boss.farm.best },
            ]}
          />
        </AtlasSection>
      ) : null}
    </AtlasFrame>
  );
}
