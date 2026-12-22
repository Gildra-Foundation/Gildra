import Link from "next/link";
import type { Lang } from "@/lib/i18n-paths";
import { foreverRecordPath } from "@/lib/forever/database/contract";
import pots from "./pots.json";
import raidProtection from "./raidProtection.json";
import { supplyCopy } from "./supplyCopy";

export type Potion = keyof typeof pots;

/** Potions worth carrying: the best of each kind the level allows. For a raid boss — against the damage it deals. */
export function Supplies({ lang, level, boss, defenses = [] }: { lang: Lang; level: number; boss?: string; defenses?: Potion[] }) {
  const c = supplyCopy[lang];
  const kinds = boss ? raidProtection[boss as keyof typeof raidProtection]?.protection as Potion[] | undefined ?? [] : defenses;
  return <ul>{[...kinds, "heal" as const, "mana" as const].map(kind => {
    const potion = pots[kind].filter(row => row.level <= level).at(-1);
    return potion ? <li key={kind}>{c[kind]}: <Link prefetch={false} href={foreverRecordPath("item", potion.id, lang)}>{potion[lang]}</Link></li> : null;
  })}</ul>;
}
