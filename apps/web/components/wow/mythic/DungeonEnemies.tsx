import type { Lang } from "@/lib/i18n-paths";
import { AtlasDisclosure, AtlasSection } from "@/components/atlas";
import { CastList } from "./CastList";
import { UnitPortrait } from "./PictureIcons";
import type { DungeonPageModel, EnemyEntry, Unit } from "./dungeonPage.types";
import { dungeonPageCopy } from "./dungeonPageCopy";
import { EnemyFilter } from "./EnemyFilter";
import styles from "./dungeonPage.module.css";

function EnemyRow({ entry, unit, ordered, locale }: { entry: EnemyEntry; unit: Unit; ordered: boolean; locale: Lang }) {
  const copy = dungeonPageCopy[locale];
  const shown = entry.pulls.slice(0, 1);
  const facts = [
    entry.level ? [copy.level, String(entry.level)] : null,
    entry.health ? [copy.health, entry.health.toLocaleString(locale)] : null,
    entry.control.length ? [copy.controlTitle, entry.control.join(", ")] : null,
  ].filter((fact) => fact !== null);
  return (
    <article>
      {entry.also.map((id) => <span key={id} id={`npc-${id}`} className={styles.anchor} />)}
      <div className={styles.enemyHead}>
        <UnitPortrait src={unit.portrait} name={unit.name} />
        <h3>{unit.name}</h3>
        {shown.length ? <a href={`#pull-${shown[0]}`}>{ordered ? copy.onPull(entry.pulls) : copy.onGroup(entry.pulls)}</a> : null}
      </div>
      {unit.note ? <p className={styles.note}>{unit.note}</p> : null}
      {unit.casts.length ? <CastList casts={unit.casts} locale={locale} /> : null}
      {facts.length ? <AtlasDisclosure className={styles.enemyFacts} summary={copy.statsAndControl}>
        <dl>{facts.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
      </AtlasDisclosure> : null}
    </article>
  );
}

/** Every enemy outside the boss rooms, in the order the route meets them. */
export function DungeonEnemies({ model, locale }: { model: DungeonPageModel; locale: Lang }) {
  const copy = dungeonPageCopy[locale];
  if (!model.enemies.length) return null;
  return (
    <AtlasSection id="enemies" title={copy.enemies}>
      <EnemyFilter locale={locale} rows={model.enemies.map((entry) => {
        const unit = model.units[entry.unit];
        return {
          id: unit.id, text: [unit.name, ...unit.casts.map((cast) => cast.name)].join(" ").toLocaleLowerCase(locale), actions: [...new Set(unit.casts.map((cast) => cast.action))],
          node: <EnemyRow entry={entry} unit={unit} ordered={model.ordered} locale={locale} />,
        };
      })} />
    </AtlasSection>
  );
}
