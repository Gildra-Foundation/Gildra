import { guideIcon } from "@/lib/forever/database/recordIcon";
import { AbilityIcon } from "../DungeonIcon";
import type { Lang } from "@/lib/i18n-paths";
import { SpellCategory } from "../SpellCategory";
import { GuideValue } from "../shared/GuideValue";
import { anaraTiming } from "./raidChangesCopy";
import timeline from "./timeline.json";
import { timelineCopy } from "./timelineCopy";
import s from "./raid.module.css";

type Spell = { id: number; cast: number; channel?: boolean; school?: string };

function SpellFacts({ spell, lang }: { spell: Spell; lang: Lang }) {
  const c = timelineCopy[lang];
  return <small data-raid-spell={spell.id}>
    {spell.cast ? <>{spell.channel ? c.channel : c.cast} <GuideValue>{spell.cast.toLocaleString(lang)} {c.seconds}</GuideValue></> : c.instant}
    {spell.school && " · " + c.damage[spell.school as keyof typeof c.damage]}
  </small>;
}

/** When the boss does what, and the answer to it. `row` is the id of the boss: links open `<row>-ability-2`. */
export function RaidTimeline({ boss, row, lang }: { boss: string; row: string; lang: Lang }) {
  const block = timeline[boss as keyof typeof timeline];
  if (!block) return null;
  const c = timelineCopy[lang];
  return <>
    <p className={s.clock}>{c[block.base as Exclude<keyof typeof c, "damage">]}{boss === "Anara Chillwind" ? ". " + anaraTiming[lang] : null}</p>
    <ol className={s.events}>{block.events.map((event, i) => <li id={`${row}-ability-${i + 1}`} key={i}>
      <b>{event.at}</b>
      <div>
        <strong>{"spell" in event && event.spell && <AbilityIcon src={guideIcon("spell", event.spell.id)} />}{event.name[lang]}</strong>
        {"spell" in event && event.spell && <>
          {"aura" in event && event.aura ? <>
            <small data-raid-spell={event.spell.id}>{c.bossCast} · {event.spell.cast.toLocaleString(lang)} {c.seconds}</small>
            <small data-raid-spell={event.aura.id}>{c.playerAura} · {c.damage[event.aura.school as keyof typeof c.damage]}</small>
          </> : <SpellFacts spell={event.spell} lang={lang} />}
          <SpellCategory id={event.spell.id} lang={lang} />
        </>}
      </div>
      <div>
        <p>{event.action[lang]}</p>
        {"related" in event && event.related?.map(skill => <div key={skill.spell.id} id={`${row}-ability-${i + 1}-${skill.spell.id}`}>
          <strong><AbilityIcon src={guideIcon("spell", skill.spell.id)} />{skill.name[lang]}</strong> {skill.action[lang]}
          <SpellFacts spell={skill.spell} lang={lang} />
          <SpellCategory id={skill.spell.id} lang={lang} />
        </div>)}
      </div>
    </li>)}</ol>
  </>;
}
