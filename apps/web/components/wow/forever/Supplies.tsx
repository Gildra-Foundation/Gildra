import Link from "next/link";
import type { Lang } from "@/lib/i18n-paths";
import { foreverRecordPath } from "@/lib/forever/database/contract";
import { supplyCopy } from "./supplyCopy";
import pots from "./pots.json";
import raidProtection from "./raidProtection.json";
import s from "./expedition.module.css";

type Kind = keyof typeof pots;
export function Supplies({ lang, level, boss, defenses = [] }: {
  lang: Lang; level: number; boss?: string; defenses?: Kind[];
}) {
  const c = supplyCopy[lang];
  const raid = boss ? raidProtection[boss as keyof typeof raidProtection] : undefined;
  const kinds = raid ? raid.protection as Kind[] : defenses;
  const list: Kind[] = [...kinds, "heal", "mana"];
  return <details className={s.quest}>
    <summary>{c.title}</summary>
    {raid && <p><strong>{c.schools}</strong> · {raid.schools.map(k => c[k as keyof typeof c]).join(" · ")}</p>}
    <ul>{list.map(kind => {
      const row = pots[kind].filter(p => p.level <= level).at(-1);
      return row && <li key={kind}>
        <Link prefetch={false} href={foreverRecordPath("item", row.id, lang)}>{row[lang]} · {c.level} {row.level}</Link>
      </li>;
    })}</ul>
    <p>{raid ? c.advice : c.supplies}</p>
  </details>;
}
