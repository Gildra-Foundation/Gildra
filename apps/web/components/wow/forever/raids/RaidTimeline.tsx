import { SpellCategory } from "../SpellCategory";
import { GuideValue } from "../shared/GuideValue";
import { useEffect, useRef } from "react";
import { useDungeonLocation } from "../../shared/dungeons/useDungeonLocation";
import type { Lang } from "@/lib/i18n-paths";
import timeline from "./timeline.json";
import { anaraTiming } from "./raidChangesCopy";
import { timelineCopy } from "./timelineCopy";
import s from "./raid.module.css";

type Spell = { id: number; cast: number; channel?: boolean; school?: string };

function SpellFacts({ spell, lang }: { spell: Spell; lang: Lang }) {
  const c = timelineCopy[lang];
  const duration = spell.cast.toLocaleString(lang);
  const label = spell.channel ? c.channel : c.cast;
  return <small data-raid-spell={spell.id}>
    {spell.cast ? <>{label} <GuideValue>{duration} {c.seconds}</GuideValue></> : c.instant}
    {spell.school && " · " + c.damage[spell.school as keyof typeof c.damage]}
  </small>;
}

export function RaidTimeline({ boss, lang }: { boss: string; lang: Lang }) {
  const block = timeline[boss as keyof typeof timeline];
  const ref = useRef<HTMLDetailsElement>(null);
  const target = useDungeonLocation().split("#")[1];
  useEffect(() => {
    if (!ref.current || !/^ability-[1-9]\d*(?:-[1-9]\d*)?$/.test(target)) return;
    const event = ref.current.querySelector("#" + target);
    if (!event) return;
    ref.current.open = true;
    event.scrollIntoView({ block: "center" });
  }, [target, boss]);
  if (!block) return null;
  const c = timelineCopy[lang];
  return <details ref={ref} className={s.events}>
    <summary>{c.title} · {block.events.length}</summary>
    <p>{c[block.base as Exclude<keyof typeof c, "damage">]}. {boss === "Anara Chillwind" ? anaraTiming[lang] : c.caution}</p>
    <ol>{block.events.map((event, i) => <li id={`ability-${i + 1}`} aria-current={target === `ability-${i + 1}` ? "location" : undefined} key={i}>
      <strong>{event.at}</strong>
      <span>{event.name[lang]}{lang === "ru" && <small lang="en">{event.name.en}</small>}
        {"spell" in event && event.spell && <>
          {"aura" in event && event.aura ? <>
            <small data-raid-spell={event.spell.id}>{c.bossCast} · {event.spell.cast.toLocaleString(lang)} {c.seconds} · #{event.spell.id}</small>
            <small data-raid-spell={event.aura.id}>{c.playerAura} · {c.damage[event.aura.school as keyof typeof c.damage]} · #{event.aura.id}</small>
          </> : <SpellFacts spell={event.spell} lang={lang} />}
          <SpellCategory id={event.spell.id} lang={lang} />
        </>}
        <span>{event.action[lang]}</span>
        {"related" in event && event.related?.map(skill => {
          const id = "ability-" + (i + 1) + "-" + skill.spell.id;
          return <span key={id} id={id} className={s.relatedCast} aria-current={target === id ? "location" : undefined}>
            <strong>{skill.name[lang]}</strong>{lang === "ru" && <small lang="en">{skill.name.en}</small>}
            <SpellFacts spell={skill.spell} lang={lang} />
            <SpellCategory id={skill.spell.id} lang={lang} />
            {skill.action[lang]}
          </span>;
        })}
      </span>
    </li>)}</ol>
    <a target="_blank" rel="noreferrer" href={block.href + "#timeline"}>{c.source} · PullPlan ↗</a>
  </details>;
}
