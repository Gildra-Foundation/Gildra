import Link from "next/link";
import type { Lang } from "@/lib/i18n-paths";
import { AtlasSection } from "@/components/atlas";
import { lootAnchor } from "./lootAnchor";
import { CastList } from "./CastList";
import { UnitPortrait } from "./PictureIcons";
import type { DungeonPageModel } from "./dungeonPage.types";
import { dungeonPageCopy } from "./dungeonPageCopy";
import styles from "./dungeonPage.module.css";

/** Every boss in route order: who, on which pull, and each ability with one line of advice. */
export function DungeonBosses({ model, locale }: { model: DungeonPageModel; locale: Lang }) {
  const copy = dungeonPageCopy[locale];
  if (!model.bosses.length) return null;
  return (
    <AtlasSection id="bosses" title={copy.bosses}>
      <ol className={styles.bosses}>
        {model.bosses.map((boss) => {
          const units = boss.units.map((id) => model.units[id]);
          return (
            <li key={boss.id} id={`boss-${boss.id}`}>
              <div className={styles.bossHead}>
                <UnitPortrait src={units[0]?.portrait} name={boss.name} size={56} />
                <div>
                  <h3>{boss.href ? <Link href={boss.href} prefetch={false}>{boss.name}</Link> : boss.name}</h3>
                  <p>
                    {boss.pull ? <a href={`#pull-${boss.pull}`}>{model.ordered ? copy.onPull([boss.pull]) : copy.onGroup([boss.pull])}</a> : null}
                    {model.loot.some((item) => item.boss === boss.id) ? <a href={lootAnchor(boss.id)}>{copy.loot}</a> : null}
                  </p>
                </div>
              </div>
              <div className={styles.bossUnits}>
                {units.map((unit) => (
                  <div key={unit.id}>
                    {units.length > 1 ? <h4>{unit.name}</h4> : null}
                    {unit.note ? <p className={styles.note}>{unit.note}</p> : null}
                    {unit.casts.length ? <CastList casts={unit.casts} locale={locale} /> : null}
                  </div>
                ))}
              </div>
            </li>
          );
        })}
      </ol>
    </AtlasSection>
  );
}
