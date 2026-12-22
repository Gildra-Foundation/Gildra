import Image from "next/image";
import { AtlasSection } from "@/components/atlas";
import { RaidPullItem } from "./RaidGuideShell";
import { RaidRouteMap } from "./RaidRouteMap";
import { HeroicNote, recordLink } from "./RaidEncounter";
import { raidGuideCopy } from "./raidGuideCopy";
import { npcHref, spellHref } from "@/lib/data/wow/raid/raidLibraryLinks";
import { pullActionIcons, roleIcons } from "./raidMechanicIcons";
import type { RaidGuideBoss, RaidGuideRoute, RaidLocale } from "./raidGuideTypes";
import type { RaidPull, RaidPullAbility } from "./raidPullTypes";
import styles from "./raidGuide.module.css";

/** The way through the raid: its map beside the order of the bosses, then the packs between them. */
export function RaidRoute({ raid, route, bosses, locale }: { raid: string; route: RaidGuideRoute; bosses: RaidGuideBoss[]; locale: RaidLocale }) {
  const t = raidGuideCopy[locale];
  const numbered = bosses.map((boss, index) => ({ id: boss.id, name: boss.name[locale], number: index + 1 }));
  return <AtlasSection id="pulls" title={t.raidMap}>
    <div className={styles.route}>
      <RaidRouteMap raid={raid} floors={route.floors} />
      <div className={styles.side}>
        <section data-raid-block="order">
          <h3>{t.order}</h3>
          {route.note ? <p>{route.note[locale]}</p> : null}
          <dl className={styles.floorList}>{route.floors.map((floor) => <div key={floor.id}>
            <dt>{floor.name[locale]}</dt>
            {numbered.filter((boss) => floor.pins.some((pin) => pin.bossSlug === boss.id)).map((boss) => <dd key={boss.id}><a href={`#boss=${boss.id}`}><b>{boss.number}</b>{boss.name}</a></dd>)}
          </div>)}</dl>
        </section>
        {route.lieutenants.length ? <section data-raid-block="lieutenants">
          <h3>{t.lieutenants}</h3>
          <ul className={styles.lieutenants}>{route.lieutenants.map((enemy) => <li key={enemy.npcId}><a {...recordLink(npcHref(enemy.npcId, locale))}>{enemy.name[locale]}</a><p>{enemy.note[locale]}</p></li>)}</ul>
        </section> : null}
      </div>
    </div>
    {route.pulls.length ? <section className={styles.pulls} data-raid-block="pulls">
      <h3>{t.pulls}</h3>
      {route.pulls.map((pull, index) => <RaidPullItem key={pull.id} id={pull.id} open={index === 0}
        summary={<><b>{index + 1}</b><span>{pull.title[locale]}</span>{pull.area ? <small>{pull.area[locale]}</small> : null}</>}>
        <Pull pull={pull} boss={numbered.find((boss) => boss.id === pull.bossSlug)} locale={locale} />
      </RaidPullItem>)}
    </section> : null}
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
      {ability.effect ? <p className={styles.signal}>{ability.effect[locale]}</p> : null}
      <HeroicNote text={ability.heroic} locale={locale} />
    </div>
  </div>;
}
