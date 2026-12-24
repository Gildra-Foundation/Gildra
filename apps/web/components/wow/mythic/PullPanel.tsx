import type { Lang } from "@/lib/i18n-paths";
import { DungeonModel } from "../shared/dungeons/DungeonModel";
import { CastDuty } from "./CastIcons";
import { SpellIcon, UnitPortrait } from "./PictureIcons";
import type { Pull, Unit } from "./dungeonPage.types";
import { dungeonPageCopy } from "./dungeonPageCopy";
import { castsForRole, type PlayerAdvice } from "./playerAdvice";
import type { PullRoleSelection } from "./pullRoleStorage";
import styles from "./pullWorkbench.module.css";

/** The selected pull: each enemy that asks something of the reader's role, then the rest in one line. */
export function PullPanel({ pull, units, role, advice, locale }: { pull: Pull; units: Record<number, Unit>; role: PullRoleSelection; advice: PlayerAdvice | null; locale: Lang }) {
  const copy = dungeonPageCopy[locale];
  const rows = pull.enemies.map(({ unit, count }) => ({ unit: units[unit], count, casts: castsForRole(units[unit].casts, role, advice) }));
  const named = (unit: Unit, count: number) => (count > 1 ? `${count} × ${unit.name}` : unit.name);
  const active = rows.filter((row) => row.casts.length > 0 || row.unit.note), rest = rows.filter((row) => !active.includes(row));

  return (
    <div data-testid="pull-selected-actions" data-role={role}>
      {!active.length ? <p className={styles.quiet}>{copy.nothing}</p> : null}
      <ul className={styles.units}>
        {active.map(({ unit, count, casts }) => (
          <li key={unit.id}>
            <div className={styles.unitHead}>
              <UnitPortrait src={unit.portrait} name={unit.name} />
              <h4><a href={unit.boss ? `#boss-${unit.boss}` : `#npc-${unit.id}`}>{named(unit, count)}</a></h4>
              {unit.displayId && unit.portrait ? <DungeonModel name={unit.name} label={unit.name} portrait={unit.portrait} retailDisplay={unit.displayId} lang={locale} /> : null}
            </div>
            {unit.note ? <p className={styles.note}>{unit.note}</p> : null}
            <ul className={styles.casts}>
              {casts.map((cast) => (
                <li key={`${cast.id}-${cast.action}-${cast.role}`} data-action-group={cast.action}>
                  <SpellIcon src={cast.icon} />
                  <div>
                    <p className={styles.castName}><b>{cast.name}</b><CastDuty action={cast.action} role={role === "all" ? cast.role : undefined} copy={copy} /></p>
                    <p>{cast.response}</p>
                    {cast.fact ? <p className={styles.fact}>{cast.fact}</p> : null}
                    {advice?.render(cast)}
                  </div>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      {rest.length ? <p className={styles.quiet}>{copy.alsoHere}: {rest.map(({ unit, count }) => named(unit, count)).join(", ")}</p> : null}
    </div>
  );
}
