import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import clsx from "clsx";
import { ArrowUpRight } from "lucide-react";
import { AtlasBadge } from "@gildra/atlas-ui/AtlasBadge";
import { DeathIcon, InterruptIcon } from "@gildra/atlas-ui/icons/game";
import { RaidArena } from "./RaidArena";
import { RaidBossPanel, RaidBossTabs, RaidCounterTools, RaidOwnRole } from "./RaidGuideShell";
import { raidGuideCopy } from "./raidGuideCopy";
import { ABILITIES } from "./raidGuideState";
import { npcHref, spellHref, spellIcon } from "@/lib/data/wow/raid/raidLibraryLinks";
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

/** Everything about one boss, in the same order for every raid: where and what matters, the course of the fight, the details in tabs. */
export function RaidEncounter({ raid, boss, locale }: { raid: string; boss: RaidGuideBoss; locale: RaidLocale }) {
  const t = raidGuideCopy[locale];
  const name = boss.name[locale];
  const deadly = new Set(boss.priorities.map((item) => item.mechanic));
  // What wipes a raid comes first.
  const mechanics = [...boss.mechanics.filter((item) => deadly.has(item.id)), ...boss.mechanics.filter((item) => !deadly.has(item.id))];
  return <RaidBossPanel id={boss.id} className={styles.boss}>
    <div className={clsx(plate.plate, styles.brief)}>
      <header className={styles.bossHead}>
        {boss.image ? <Image src={boss.image} alt={name} width={72} height={72} /> : null}
        <h2 id={`${boss.id}-title`}>{name}{boss.heroicOnly ? <AtlasBadge>{t.heroic}</AtlasBadge> : null}</h2>
        <p>{boss.goal[locale]}</p>
        {boss.before ? <p><b>{t.before}:</b> {boss.before[locale]}</p> : null}
      </header>
      <RaidArena className={styles.arena} raid={raid} boss={boss.id} name={name} views={boss.arena.views} />
      <section className={styles.priorities} data-raid-block="priorities">
        <h3><DeathIcon size={18} />{t.priorities}</h3>
        <ol>{boss.priorities.map((item) => <li key={item.mechanic}>
          <a href={`#boss=${boss.id}&mechanic=${item.mechanic}`}>{item.title[locale]}</a>
          <p><Variant normal={item.body} heroic={item.heroicBody} locale={locale} /></p>
        </li>)}</ol>
        {boss.video ? <a className={styles.video} href={boss.video.url} target="_blank" rel="noreferrer">{t.video} · {boss.video.author}<ArrowUpRight size={16} aria-hidden="true" /></a> : null}
      </section>
      <RaidOwnRole advice={boss.roles.map((role) => ({ roles: role.roles, content: <div className={styles.own} data-raid-own-role={role.label}><RoleAdvice role={role} locale={locale} /></div> }))} />
    </div>

    <section className={styles.phases} data-raid-block="phases">
      <h3>{t.phases}</h3>
      <ol style={{ "--steps": boss.flow.length } as CSSProperties}>{boss.flow.map((step) => <Step key={step.id} step={step} locale={locale} />)}</ol>
    </section>

    <RaidBossTabs label={t.details} tabs={[
      { id: ABILITIES, label: t.abilities, content: <Table name={t.ability} locale={locale}>{mechanics.map((item) => <Mechanic key={item.id} boss={boss.id} item={item} deadly={deadly.has(item.id)} locale={locale} />)}</Table> },
      { id: "roles", label: t.roleTitle, content: <div className={styles.roles}>{boss.roles.map((role) => <RoleAdvice key={role.label} role={role} locale={locale} />)}</div> },
      { id: "places", label: t.places, content: <Places arena={boss.arena} locale={locale} /> },
      ...(boss.enemies.length ? [{ id: "enemies", label: t.enemies, content: <Table name={t.enemy} locale={locale}>{boss.enemies.map((enemy) => <Enemy key={enemy.id} enemy={enemy} locale={locale} />)}</Table> }] : []),
    ]} />
  </RaidBossPanel>;
}

function Step({ step, locale }: { step: RaidGuideStep; locale: RaidLocale }) {
  return <li>
    <h4>{step.title[locale]}</h4>
    {step.when ? <p className={styles.quiet}>{step.when[locale]}</p> : null}
    <p><Variant normal={step.body} heroic={step.heroicBody} locale={locale} /></p>
    {step.next ? <p><b>{raidGuideCopy[locale].nextPhase}:</b> {step.next[locale]}</p> : null}
    <HeroicNote text={step.heroic} locale={locale} />
  </li>;
}

/** Rows of three: who or what, what happens, what to do about it. */
function Table({ name, locale, children }: { name: string; locale: RaidLocale; children: ReactNode }) {
  const t = raidGuideCopy[locale];
  return <div className={styles.table}>
    <div className={styles.tableHead} aria-hidden="true"><span>{name}</span><span>{t.happens}</span><span>{t.answer}</span></div>
    <ul>{children}</ul>
  </div>;
}

/** A cell with its column's name, which the phone shows and a screen reader reads. */
function Cell({ label, answer, children }: { label: string; answer?: boolean; children: ReactNode }) {
  return <div className={answer ? styles.answer : styles.happens}><span className={styles.cellLabel}>{label}</span>{children}</div>;
}

function Mechanic({ boss, item, deadly, locale }: { boss: string; item: RaidGuideMechanic; deadly: boolean; locale: RaidLocale }) {
  const t = raidGuideCopy[locale];
  const Fallback = mechanicIcons[item.tags[0]];
  // When the phase occupies the second line under the spell, group action tags with the response.
  const hasStages = Boolean(item.stages?.length);
  const tags = <ul className={styles.tags}>
    {item.tags.map((tag) => { const Icon = mechanicIcons[tag]; return <li key={tag} data-tag={tag}><Icon size={16} />{t.tags[tag]}</li>; })}
  </ul>;
  return <li id={`mechanic-${boss}-${item.id}`} tabIndex={-1} data-raid-mechanic={item.id} data-heroic={item.heroicOnly || undefined}>
    <div className={styles.subject}>
      {item.icon ? <Image src={item.icon} alt="" width={40} height={40} /> : <span className={styles.noIcon}><Fallback size={20} /></span>}
      <div>
        <h3>{item.spellId ? <a {...recordLink(spellHref(item.spellId, locale))}>{item.name[locale]}</a> : item.name[locale]}{deadly ? <span className={styles.deadly} role="img" aria-label={t.deadly} title={t.deadly}><DeathIcon size={16} /></span> : null}</h3>
        {hasStages ? null : tags}
        {item.heroicOnly || item.stages ? <small>{[item.heroicOnly ? t.heroic : "", ...(item.stages?.map((stage) => stage[locale]) ?? [])].filter(Boolean).join(" · ")}</small> : null}
      </div>
    </div>
    <Cell label={t.happens}><p>{item.signal[locale]}</p></Cell>
    <Cell label={t.answer} answer>
      {hasStages ? tags : null}
      <p>{item.response[locale]}</p>
      {item.casters ? <p><b>{t.interruptTarget}:</b> {item.casters.map((caster) => caster[locale]).join(", ")}</p> : null}
      {ROLES.map((role) => item.roleActions?.[role] ? <p key={role} className={styles.roleAction} data-role-action={role}><b>{t.roles[role]}:</b> {item.roleActions[role][locale]}</p> : null)}
      <HeroicNote text={item.heroic} locale={locale} />
      {item.counters.length ? <RaidCounterTools kinds={item.counters} roles={item.counterRoles} /> : null}
    </Cell>
  </li>;
}

function Places({ arena, locale }: { arena: RaidGuideArena; locale: RaidLocale }) {
  const t = raidGuideCopy[locale];
  const places = [
    ...(arena.intro ? [{ id: "start", title: t.start, body: arena.intro[locale] }] : []),
    ...arena.steps.map((step) => ({ id: step.id, title: step.title[locale], body: step.body[locale] })),
  ];
  return <div className={styles.places}>
    {places.map((place) => <article key={place.id}><h3>{place.title}</h3><p>{place.body}</p></article>)}
    {arena.caption || arena.notes.length ? <article>
      <h3>{arena.title[locale]}</h3>
      {arena.caption ? <p><Variant normal={arena.caption} heroic={arena.heroicCaption} locale={locale} /></p> : null}
      {arena.notes.length ? <ul className={styles.bullets}>{arena.notes.map((note) => <li key={note.text.en} data-heroic={note.heroicOnly || undefined}>{note.text[locale]}</li>)}</ul> : null}
    </article> : null}
  </div>;
}

function RoleAdvice({ role, locale }: { role: RaidGuideRoleAdvice; locale: RaidLocale }) {
  const t = raidGuideCopy[locale];
  const Icon = roleIcons[role.label];
  return <article data-for-role={role.roles.join(" ")}>
    <h3><Icon size={18} />{t.roles[role.label]}</h3>
    {role.position ? <p>{role.position[locale]}</p> : null}
    {role.roles.some((item) => item !== "tank") ? <p className={styles.evoker}>{t.evokerRange}</p> : null}
    {role.actions.length ? <ul className={styles.bullets}>{role.actions.map((action) => <li key={action.en}>{action[locale]}</li>)}</ul> : null}
    <HeroicNote text={role.heroic} locale={locale} />
  </article>;
}

function Enemy({ enemy, locale }: { enemy: RaidGuideEnemy; locale: RaidLocale }) {
  const t = raidGuideCopy[locale];
  const castIcon = spellIcon(enemy.cast?.spellId);
  const meta = [enemy.heroicOnly ? t.heroic : "", enemy.label?.[locale] ?? ""].filter(Boolean).join(" · ");
  return <li data-raid-enemy={enemy.id} data-heroic={enemy.heroicOnly || undefined}>
    <div className={styles.subject}>
      {enemy.portrait ? <Portrait src={enemy.portrait} position={enemy.portraitPosition} /> : null}
      <div>
        <h3>{enemy.npcId ? <a {...recordLink(npcHref(enemy.npcId, locale))}>{enemy.name[locale]}</a> : enemy.name[locale]}</h3>
        {meta ? <small>{meta}</small> : null}
      </div>
    </div>
    <Cell label={t.happens}>
      <p>{enemy.description[locale]}</p>
      {enemy.spells ? <p><b>{t.spells}:</b> {enemy.spells[locale]}</p> : null}
      {enemy.cast ? <p className={styles.cast}>{enemy.cast.interrupt ? <InterruptIcon size={16} /> : null}<span>{castIcon && <Image src={castIcon} alt="" width={24} height={24} className={styles.castIcon} />}<a {...recordLink(spellHref(enemy.cast.spellId, locale))}>{enemy.cast.name[locale]}</a>. {enemy.cast.description[locale]}</span></p> : null}
      {enemy.death ? <p className={styles.cast}><DeathIcon size={16} /><span>{enemy.death[locale]}</span></p> : null}
    </Cell>
    <Cell label={t.answer} answer>
      {enemy.action ? <p>{enemy.action[locale]}</p> : null}
      {enemy.cast ? <p>{enemy.cast.action[locale]}</p> : null}
    </Cell>
  </li>;
}

/** An enemy's portrait; some are cut out of a larger journal scene. */
function Portrait({ src, position }: { src: string; position?: string }) {
  return <Image className={styles.portrait} src={src} alt="" width={112} height={112} unoptimized={Boolean(position)} style={position ? { objectFit: "none", objectPosition: position } : undefined} />;
}
