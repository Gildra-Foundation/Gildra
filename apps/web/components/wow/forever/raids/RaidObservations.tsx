import { SpellCategory } from "../SpellCategory";
import { RaidSightings } from "./RaidSightings";
import { GuideValue } from "../shared/GuideValue";
import { useEffect, useRef } from "react";
import type { Lang } from "@/lib/i18n-paths";
import type { RaidId } from "./raidInfo";
import records from "./combatLog.json";
import s from "./observations.module.css";

const copy = {
  ru: {
    title: "Журнал боя", sessions: "Записей", level: "Уровень", hp: "Здоровье",
    melee: "Урон до брони", hits: "ударов", starts: "Начато", successes: "Применено",
    note: "В выборке есть призванные существа. Состав паков и частота способностей могут отличаться. Начало каста без применения само по себе не подтверждает прерывание.",
    empty: "В этих записях нет данных о применении способностей.",
  },
  en: {
    title: "Combat log", sessions: "Sessions", level: "Level", hp: "Health",
    melee: "Damage before armor", hits: "hits", starts: "Started", successes: "Succeeded",
    note: "Includes summoned creatures. Pack composition and ability frequency may vary. A start without a success does not confirm an interrupt.",
    empty: "No ability casts recorded in this sample.",
  },
};

export function RaidObservations({ slug, lang, hash }: { slug: RaidId; lang: Lang; hash?: string }) {
  const panel = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!hash || !/^npc-\d+(-spell-\d+)?$/.test(hash)) return;
    const target = panel.current?.querySelector("#" + hash);
    if (!target || !panel.current) return;
    panel.current.open = true;
    const actor = target.closest("details");
    if (actor) actor.open = true;
    target.scrollIntoView({ block: "center" });
  }, [hash, slug]);
  const rows = records.filter(r => r.raid === slug).sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang));
  if (!rows.length) return null;
  const c = copy[lang];
  const format = new Intl.NumberFormat(lang);
  return <details className={s.log} ref={panel}>
    <summary>{c.title} · {rows.length}</summary>
    <p>{c.note}</p>
    {rows.map(row => <details id={"npc-" + row.id} key={row.id}>
      <summary>{row.name[lang]} <small>#{row.id}</small></summary>
      <small>{lang === "ru" && row.name.en + " · "}{c.sessions} {row.sessions}</small>
      {row.levels.map(({ level, health, melee }) => <p key={level}>
        {c.level} {level} · {c.hp} {format.format(health)}
        {melee && <span>{c.melee} <GuideValue>{format.format(melee.low)}–{format.format(melee.high)}</GuideValue> · {c.hits} {melee.hits}</span>}
      </p>)}
      <RaidSightings slug={slug} lang={lang} name={row.name[lang]} positions={row.positions} />
      {!row.casts.length && <p>{c.empty}</p>}
      {row.casts.map(cast => <div key={cast.id} id={`npc-${row.id}-spell-${cast.id}`}>
        {cast.name[lang]} <small>#{cast.id}</small>
        <SpellCategory id={cast.id} lang={lang} />
        <span><GuideValue>{c.starts} {cast.starts}</GuideValue> · <GuideValue>{c.successes} {cast.successes}</GuideValue></span>
      </div>)}
    </details>)}
    <p>1.60.1.71346 · <a href="https://efficient.games" rel="noreferrer" target="_blank">Efficient Games</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></p>
  </details>;
}
