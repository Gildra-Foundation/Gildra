import Image from "next/image";
import clsx from "clsx";
import { ArrowUpRight } from "lucide-react";
import { AtlasBadge } from "@gildra/atlas-ui/AtlasBadge";
import { AtlasFillGrid } from "@gildra/atlas-ui/AtlasFillGrid";
import { DeathIcon, InterruptIcon } from "@gildra/atlas-ui/icons/game";
import { RaidArena } from "./RaidArena";
import { RaidBossPanel, RaidCounterTools } from "./RaidGuideShell";
import { raidGuideCopy } from "./raidGuideCopy";
import { npcHref, spellHref } from "@/lib/data/wow/raid/raidLibraryLinks";
import { mechanicIcons, roleIcons } from "./raidMechanicIcons";
import type { GuideRole, GuideText, RaidGuideArena, RaidGuideBoss, RaidGuideEnemy, RaidGuideMechanic, RaidGuideRoleAdvice, RaidGuideStep, RaidLocale } from "./raidGuideTypes";
import plate from "@/components/wow/shared/frames/plate.module.css";
import styles from "./raidGuide.module.css";

const ROLES: GuideRole[] = ["tank", "healer", "melee", "ranged"];

/** Links to other sites open beside the guide; the library is part of it. */
export const recordLink = (href: string) => href.startsWith("/") ? { href } : { href, target: "_blank", rel: "noreferrer" };

/** Text that Heroic replaces: both versions are in the page, the difficulty switch shows one. */
function Variant({ normal, heroic, locale }: { normal: GuideText; heroic?: GuideText; locale: RaidLocale }) {
  if (!heroic) return normal[locale];
  return <><span data-normal>{normal[locale]}</span><span data-heroic>{heroic[locale]}</span></>;
}

export function HeroicNote({ text, locale }: { text?: GuideText; locale: RaidLocale }) {
  return text ? <p className={styles.heroic} data-heroic><b>{raidGuideCopy[locale].heroic}:</b> {text[locale]}</p> : null;
}

/** Everything about one boss, in the same order for every raid; a block without data is left out. */
export function RaidEncounter({ raid, boss, locale }: { raid: string; boss: RaidGuideBoss; locale: RaidLocale }) {
  const t = raidGuideCopy[locale];
  const name = boss.name[locale];
  return <RaidBossPanel id={boss.id} className={styles.boss}>
    <div className={clsx(plate.plate, styles.brief)}>
      <header className={styles.bossHead}>
        {boss.image ? <Image src={boss.image} alt={name} width={64} height={64} /> : null}
        <div>
          <h2 id={`${boss.id}-title`}>{name}{boss.heroicOnly ? <AtlasBadge>{t.heroic}</AtlasBadge> : null}</h2>
          <p>{boss.goal[locale]}</p>
          {boss.before ? <p><b>{t.before}:</b> {boss.before[locale]}</p> : null}
        </div>
        {boss.video ? <a href={boss.video.url} target="_blank" rel="noreferrer">{t.video} · {boss.video.author}<ArrowUpRight size={16} aria-hidden="true" /></a> : null}
      </header>

      <section className={styles.priorities} data-raid-block="priorities">
        <h3>{t.priorities}</h3>
        <ol>{boss.priorities.map((item) => <li key={item.mechanic}>
          <a href={`#boss=${boss.id}&mechanic=${item.mechanic}`}>{item.title[locale]}</a>
          <p><Variant normal={item.body} heroic={item.heroicBody} locale={locale} /></p>
        </li>)}</ol>
      </section>
    </div>

    <div className={styles.work} data-map={boss.arena.views.length > 0 || undefined}>
      <section data-raid-block="abilities">
        <h3>{t.abilities}</h3>
        <ol className={styles.mechanics}>{boss.mechanics.map((item) => <Mechanic key={item.id} boss={boss.id} item={item} locale={locale} />)}</ol>
      </section>
      <div className={styles.side}>
        <Arena raid={raid} boss={boss} arena={boss.arena} locale={locale} />
      </div>
    </div>

    <Phases steps={boss.flow} locale={locale} />

    <section className={styles.roles} data-raid-block="roles">
      <h3>{t.roleTitle}</h3>
      <div>{boss.roles.map((role) => <RoleAdvice key={role.label} role={role} locale={locale} />)}</div>
    </section>

    {boss.enemies.length ? <section className={styles.enemies} data-raid-block="enemies">
      <h3>{t.enemies}</h3>
      <ul>{boss.enemies.map((enemy) => <Enemy key={enemy.id} enemy={enemy} locale={locale} />)}</ul>
    </section> : null}
  </RaidBossPanel>;
}

function Mechanic({ boss, item, locale }: { boss: string; item: RaidGuideMechanic; locale: RaidLocale }) {
  const t = raidGuideCopy[locale];
  const Fallback = mechanicIcons[item.tags[0]];
  return <li id={`mechanic-${boss}-${item.id}`} tabIndex={-1} data-raid-mechanic={item.id} data-heroic={item.heroicOnly || undefined}>
    {item.icon ? <Image src={item.icon} alt="" width={36} height={36} /> : <span className={styles.noIcon}><Fallback size={20} /></span>}
    <div className={styles.mechanicName}>
      <h4>{item.spellId ? <a {...recordLink(spellHref(item.spellId, locale))}>{item.name[locale]}</a> : item.name[locale]}</h4>
      <ul className={styles.tags}>
        {item.tags.map((tag) => { const Icon = mechanicIcons[tag]; return <li key={tag} data-tag={tag}><Icon size={16} />{t.tags[tag]}</li>; })}
      </ul>
      {item.heroicOnly || item.stages ? <small>{[item.heroicOnly ? t.heroic : "", ...(item.stages?.map((stage) => stage[locale]) ?? [])].filter(Boolean).join(" · ")}</small> : null}
    </div>
    <div className={styles.mechanicText}>
      <p>{item.response[locale]}</p>
      <p className={styles.signal}>{item.signal[locale]}</p>
      {item.casters ? <p className={styles.signal}><b>{t.interruptTarget}:</b> {item.casters.map((caster) => caster[locale]).join(", ")}</p> : null}
      {ROLES.map((role) => item.roleActions?.[role] ? <p key={role} className={styles.roleAction} data-role-action={role}><b>{t.roles[role]}:</b> {item.roleActions[role][locale]}</p> : null)}
      <HeroicNote text={item.heroic} locale={locale} />
      {item.counters.length ? <RaidCounterTools kinds={item.counters} roles={item.counterRoles} /> : null}
    </div>
  </li>;
}

function Arena({ raid, boss, arena, locale }: { raid: string; boss: RaidGuideBoss; arena: RaidGuideArena; locale: RaidLocale }) {
  return <section data-raid-block="arena">
    <h3>{arena.title[locale]}</h3>
    {arena.views.length ? <RaidArena raid={raid} boss={boss.id} name={boss.name[locale]} views={arena.views} /> : null}
    {arena.intro ? <p>{arena.intro[locale]}</p> : null}
    {arena.relation ? <p><b>{arena.relation[locale]}</b></p> : null}
    {arena.steps.length ? <dl className={styles.places}>{arena.steps.map((step) => <div key={step.id}><dt>{step.title[locale]}</dt><dd>{step.body[locale]}</dd></div>)}</dl> : null}
    {arena.notes.length ? <ul className={styles.bullets}>{arena.notes.map((note) => <li key={note.text.en} data-heroic={note.heroicOnly || undefined}>{note.text[locale]}</li>)}</ul> : null}
    {arena.caption ? <p><Variant normal={arena.caption} heroic={arena.heroicCaption} locale={locale} /></p> : null}
  </section>;
}

function Phases({ steps, locale }: { steps: RaidGuideStep[]; locale: RaidLocale }) {
  const t = raidGuideCopy[locale];
  return <section className={styles.phases} data-raid-block="phases">
    <h3>{t.phases}</h3>
    <AtlasFillGrid as="ol" gap="lg" min={260} max={4}>{steps.map((step) => <article key={step.id}>
      <h4>{step.title[locale]}</h4>
      {step.when ? <p className={styles.signal}>{step.when[locale]}</p> : null}
      <p><Variant normal={step.body} heroic={step.heroicBody} locale={locale} /></p>
      {step.next ? <p><b>{t.nextPhase}:</b> {step.next[locale]}</p> : null}
      <HeroicNote text={step.heroic} locale={locale} />
    </article>)}</AtlasFillGrid>
  </section>;
}

function RoleAdvice({ role, locale }: { role: RaidGuideRoleAdvice; locale: RaidLocale }) {
  const t = raidGuideCopy[locale];
  const Icon = roleIcons[role.label];
  return <article data-for-role={role.roles.join(" ")}>
    <h4><Icon size={18} />{t.roles[role.label]}</h4>
    {role.position ? <p>{role.position[locale]}</p> : null}
    {role.roles.some((item) => item !== "tank") ? <p className={styles.evoker}>{t.evokerRange}</p> : null}
    {role.actions.length ? <ul className={styles.bullets}>{role.actions.map((action) => <li key={action.en}>{action[locale]}</li>)}</ul> : null}
    <HeroicNote text={role.heroic} locale={locale} />
  </article>;
}

function Enemy({ enemy, locale }: { enemy: RaidGuideEnemy; locale: RaidLocale }) {
  const t = raidGuideCopy[locale];
  const meta = [enemy.heroicOnly ? t.heroic : "", enemy.label?.[locale] ?? ""].filter(Boolean).join(" · ");
  return <li data-raid-enemy={enemy.id} data-heroic={enemy.heroicOnly || undefined}>
    {enemy.portrait ? <Portrait src={enemy.portrait} position={enemy.portraitPosition} /> : null}
    <div>
      <h4>{enemy.npcId ? <a {...recordLink(npcHref(enemy.npcId, locale))}>{enemy.name[locale]}</a> : enemy.name[locale]}{meta ? <small>{meta}</small> : null}</h4>
      {enemy.action ? <p>{enemy.action[locale]}</p> : null}
      <p className={styles.signal}>{enemy.description[locale]}</p>
      {enemy.spells ? <p className={styles.signal}><b>{t.spells}:</b> {enemy.spells[locale]}</p> : null}
      {enemy.cast ? <p className={styles.cast}>{enemy.cast.interrupt ? <InterruptIcon size={16} /> : null}<span><a {...recordLink(spellHref(enemy.cast.spellId, locale))}>{enemy.cast.name[locale]}</a>. {enemy.cast.description[locale]} {enemy.cast.action[locale]}</span></p> : null}
      {enemy.death ? <p className={styles.cast}><DeathIcon size={16} /><span>{enemy.death[locale]}</span></p> : null}
    </div>
  </li>;
}

/** An enemy's portrait; some are cut out of a larger journal scene. */
function Portrait({ src, position }: { src: string; position?: string }) {
  return <Image className={styles.portrait} src={src} alt="" width={112} height={112} unoptimized={Boolean(position)} style={position ? { objectFit: "none", objectPosition: position } : undefined} />;
}
