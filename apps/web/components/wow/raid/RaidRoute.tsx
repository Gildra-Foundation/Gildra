import Image from "next/image";
import { AtlasSection } from "@/components/atlas";
import { RaidBossList, RaidPullItem } from "./RaidGuideShell";
import { RaidRouteMap } from "./RaidRouteMap";
import { HeroicNote, recordLink } from "./RaidEncounter";
import { raidGuideCopy } from "./raidGuideCopy";
import { npcHref, spellHref } from "@/lib/data/wow/raid/raidLibraryLinks";
import { pullActionIcons, roleIcons } from "./raidMechanicIcons";
import type { RaidGuideBoss, RaidGuideRoute, RaidLocale } from "./raidGuideTypes";
import type { RaidPull, RaidPullAbility } from "./raidPullTypes";
import styles from "./raidGuide.module.css";

const numberedBosses = (bosses: RaidGuideBoss[], locale: RaidLocale) => bosses.map((boss, index) => ({ id: boss.id, name: boss.name[locale], number: index + 1 }));

/** Bosses whose list has room for their goals beside the map. */
const FEW = 6;

/** The raid at a glance: its map beside its bosses in order. A press on a boss opens the boss. */
export function RaidRoute({ raid, route, bosses, locale }: { raid: string; route: RaidGuideRoute; bosses: RaidGuideBoss[]; locale: RaidLocale }) {
  const t = raidGuideCopy[locale];
  const floorOf = (id: string) => route.floors.findIndex((floor) => floor.pins.some((pin) => pin.bossSlug === id));
  return <AtlasSection id="pulls" title={t.raidMap}>
    <div className={styles.route}>
      <RaidRouteMap raid={raid} floors={route.floors} />
      <div data-raid-block="order">
        <RaidBossList label={t.bosses} items={bosses.map((boss, index) => {
          const floor = floorOf(boss.id);
          return { id: boss.id, content: <>
            <b>{index + 1}</b>
            {boss.image ? <Image src={boss.image} alt="" width={44} height={44} /> : null}
            <span><strong>{boss.name[locale]}</strong>
              {floor >= 0 && route.floors.length > 1 ? <small>{`${t.floor} ${floor + 1} · ${route.floors[floor].name[locale]}`}</small> : null}
              {bosses.length <= FEW ? <small>{boss.goal[locale]}</small> : null}</span>
          </> };
        })} />
        {route.note ? <p className={styles.orderNote}>{route.note[locale]}</p> : null}
        {route.lieutenants.length && !route.pulls.length ? <section className={styles.lieutenants} data-raid-block="lieutenants">
          <h3>{t.lieutenants}</h3>
          <ul>{route.lieutenants.map((enemy) => <li key={enemy.npcId}><a {...recordLink(npcHref(enemy.npcId, locale))}>{enemy.name[locale]}</a><p>{enemy.note[locale]}</p></li>)}</ul>
        </section> : null}
      </div>
    </div>
  </AtlasSection>;
}

/** The enemies between the bosses, in order. */
export function RaidTrash({ route, bosses, locale }: { route: RaidGuideRoute; bosses: RaidGuideBoss[]; locale: RaidLocale }) {
  const t = raidGuideCopy[locale];
  const numbered = numberedBosses(bosses, locale);
  if (!route.pulls.length) return null;
  return <AtlasSection id="trash" title={t.pulls}>
    <div className={styles.pulls} data-raid-block="pulls">
      {route.pulls.map((pull, index) => <RaidPullItem key={pull.id} id={pull.id}
        summary={<><b>{index + 1}</b><span>{pull.title[locale]}</span>{pull.area ? <small>{pull.area[locale]}</small> : null}</>}>
        <Pull pull={pull} boss={numbered.find((boss) => boss.id === pull.bossSlug)} locale={locale} />
      </RaidPullItem>)}
    </div>
  </AtlasSection>;
}

function Pull({ pull, boss, locale }: { pull: RaidPull; boss?: { id: string; name: string }; locale: RaidLocale }) {
  const t = raidGuideCopy[locale];
  const byEnemy = (name: string) => pull.abilities.filter((ability) => ability.caster?.en === name);
  const shared = pull.abilities.filter((ability) => !pull.enemies.some((enemy) => enemy.name.en === ability.caster?.en));
  return <div className={styles.pullBody}>
    <p className={styles.call}>{pull.call[locale]}</p>
    {pull.enemies.length ? <ul className={styles.packs}>{pull.enemies.map((enemy) => <li key={enemy.name.en}>
      <h4>{enemy.count !== undefined ? `${enemy.count} × ` : ""}{enemy.npcId ? <a {...recordLink(npcHref(enemy.npcId, locale))}>{enemy.name[locale]}</a> : enemy.name[locale]}<small data-priority={enemy.priority}>{t.pullPriority[enemy.priority]}</small></h4>
      {enemy.note ? <p>{enemy.note[locale]}</p> : null}
      {byEnemy(enemy.name.en).map((ability) => <PullAbility key={ability.name.en} ability={ability} locale={locale} />)}
    </li>)}</ul> : <p>{t.noEnemies}</p>}
    {shared.map((ability) => <PullAbility key={ability.name.en} ability={ability} locale={locale} />)}
    <div className={styles.pullRoles}>{(["tank", "healer", "dps"] as const).map((role) => {
      const Icon = roleIcons[role];
      return <section key={role} data-for-role={role === "dps" ? "melee ranged" : role}><h4><Icon size={18} />{t.pullRoles[role]}</h4><ul className={styles.bullets}>{pull.roles[role].map((task) => <li key={task.en}>{task[locale]}</li>)}</ul></section>;
    })}</div>
    {pull.direction ? <p>{pull.direction[locale]}</p> : null}
    {boss ? <p><b>{t.nextBoss}:</b> <a href={`#boss=${boss.id}`}>{boss.name}</a></p> : null}
  </div>;
}

function PullAbility({ ability, locale }: { ability: RaidPullAbility; locale: RaidLocale }) {
  const t = raidGuideCopy[locale];
  const Icon = ability.action ? pullActionIcons[ability.action] : null;
  return <div className={styles.pullAbility} data-raid-ability={ability.spellId} data-heroic={ability.heroicOnly || undefined}>
    {ability.icon ? <Image src={ability.icon} alt="" width={28} height={28} /> : null}
    <div>
      <p><strong>{ability.spellId ? <a {...recordLink(spellHref(ability.spellId, locale))}>{ability.name[locale]}</a> : ability.name[locale]}</strong>{Icon && ability.action ? <span className={styles.tag}><Icon size={16} />{t.pullActions[ability.action]}</span> : null}</p>
      {ability.response ? <p>{ability.response[locale]}</p> : null}
      {ability.effect ? <p className={styles.quiet}>{ability.effect[locale]}</p> : null}
      <HeroicNote text={ability.heroic} locale={locale} />
    </div>
  </div>;
}
