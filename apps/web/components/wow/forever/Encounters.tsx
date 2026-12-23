import { Crosshair, Footprints, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import Link from "next/link";
import type { Lang } from "@/lib/i18n-paths";
import { itemQualityColors } from "@/lib/atlas/dataPalette";
import { DungeonPortrait } from "../shared/dungeons/DungeonPortrait";
import { dungeonGuideCopy } from "./dungeonGuideCopy";
import styles from "./encounters.module.css";

export type EncounterSkill = {
  key: string; name: string; text?: string; icon?: string; sign?: ReactNode;
  /** The address of the line. */
  id?: string;
  /** Orders for one role: hidden when the reader chose another. */
  party?: "tank" | "healer" | "dps";
};
export type EncounterItem = { id: number; name: string; icon: string; href?: string; quality?: number; rate?: string };

const qualityColor = (quality?: number) => quality !== undefined && quality in itemQualityColors ? itemQualityColors[quality as keyof typeof itemQualityColors].text : undefined;
const VISIBLE_ITEMS = 6;

function Items({ items }: { items: EncounterItem[] }) {
  return <ul className={styles.items}>{items.map(item => {
    const body = <>
      {/* eslint-disable-next-line @next/next/no-img-element -- a 28 px game icon served as is */}
      <img src={item.icon} alt="" width={28} height={28} loading="lazy" decoding="async" />
      <span style={{ color: qualityColor(item.quality) }}>{item.name}</span>
      {item.rate ? <small>{item.rate}</small> : null}
    </>;
    return <li key={item.id}>{item.href ? <Link href={item.href} prefetch={false}>{body}</Link> : <span>{body}</span>}</li>;
  })}</ul>;
}

/** Abilities or orders by role: the icon, the name and what to do about it. */
export function EncounterSkills({ skills }: { skills: EncounterSkill[] }) {
  return <dl className={styles.skills}>{skills.map(skill => <div key={skill.key} id={skill.id} data-for={skill.party}>
    <dt>
      {skill.sign ?? (skill.icon
        // eslint-disable-next-line @next/next/no-img-element -- a 28 px game icon served as is
        ? <img src={skill.icon} alt="" width={28} height={28} loading="lazy" decoding="async" /> : skill.key === "pull" ? <Footprints size={18} aria-hidden /> : skill.key === "priority" ? <Crosshair size={18} aria-hidden /> : <Sparkles size={18} aria-hidden />)}
      {skill.name}
    </dt>
    {skill.text ? <dd>{skill.text}</dd> : null}
  </div>)}</dl>;
}

/** What a boss drops: the first of it, the rest folded. */
export function EncounterLoot({ items, lang, visible = VISIBLE_ITEMS }: { items: EncounterItem[]; lang: Lang; visible?: number }) {
  const copy = dungeonGuideCopy[lang];
  if (!items.length) return null;
  // One more item takes the room of the line that would hide it.
  const shown = items.length > visible + 1 ? visible : items.length;
  return <div className={styles.loot}>
    <h4>{copy.loot}</h4>
    <Items items={items.slice(0, shown)} />
    {items.length > shown ? <details>
      <summary>{copy.moreLoot} · {items.length - shown}</summary>
      <Items items={items.slice(shown)} />
    </details> : null}
  </div>;
}

/**
 * One boss of a dungeon, the same on every page: who it is, what to do, what it drops. EncounterStage lays the rows out.
 * Everything is in the server HTML; `tools` are the client parts (progress, 3D, timeline).
 */
export function EncounterRow({ order, name, alias, portrait, facts, links, notes = [], skills, items = [], tools, lang }: {
  order: number;
  name: string;
  /** The game's English name under a translated one. */
  alias?: string;
  portrait?: string;
  facts?: ReactNode;
  links?: ReactNode;
  notes?: string[];
  skills: EncounterSkill[];
  items?: EncounterItem[];
  tools?: ReactNode;
  lang: Lang;
}) {
  return <>
    <div className={styles.who}>
      {portrait ? <DungeonPortrait src={portrait} size={72} shape="square" /> : null}
      <div>
        <h3>{order}. {name}</h3>
        {alias && alias !== name ? <small lang="en">{alias}</small> : null}
        {facts}
        {links ? <div className={styles.links}>{links}</div> : null}
      </div>
    </div>
    <div className={styles.what}>
      {notes.map(note => <p key={note}>{note}</p>)}
      {skills.length ? <EncounterSkills skills={skills} /> : null}
      {tools}
    </div>
    <EncounterLoot items={items} lang={lang} visible={4} />
  </>;
}

/** The dangerous enemies between the bosses, two in a row. */
export function EnemyList({ children }: { children: ReactNode }) {
  return <ul className={styles.enemies}>{children}</ul>;
}

export function EnemyRow({ id, name, portrait, facts, links, skills }: { id?: string; name: string; portrait?: string; facts?: ReactNode; links?: ReactNode; skills: EncounterSkill[] }) {
  return <li id={id}>
    {portrait ? <DungeonPortrait src={portrait} size={44} shape="square" /> : <span />}
    <div>
      <header><h3>{name}</h3>{links ? <div className={styles.links}>{links}</div> : null}</header>
      {facts}
      {skills.length ? <EncounterSkills skills={skills} /> : null}
    </div>
  </li>;
}
