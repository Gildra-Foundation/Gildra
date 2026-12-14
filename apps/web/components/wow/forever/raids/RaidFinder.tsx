"use client";
import { useState } from "react";
import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import type { Lang } from "@/lib/i18n-paths";
import { ForeverSearch } from "../shared/ForeverFilters";
import { ForeverIcon } from "../shared/ForeverPanel";
import { matchesSearch } from "../foreverFilters";
import { RaidGearFields } from "./RaidGearFields";
import { allGear, matchesGear } from "./gearFilter";
import { gearCopy } from "./gearCopy";
import { catalogCopy } from "./catalogCopy";
import s from "./catalog.module.css";

export type RaidResult = {
  name: Record<Lang, string>; note: string; href: string; icon?: string; item?: number;
};

export function RaidFinder({ lang, entries }: { lang: Lang; entries: RaidResult[] }) {
  const [query, change] = useState("");
  const [limit, show] = useState(6);
  const c = catalogCopy[lang];
  const [gear, setGear] = useState(allGear);
  const g = gearCopy[lang];
  const active = Boolean(query.trim() || gear.player);
  const matches = active ? entries.filter(({name, item}) =>
    (!gear.player || (item && matchesGear(item, gear))) && matchesSearch(query, [name.en, name.ru])) : [];
  function search(text: string) {
    change(text);
    show(6);
  }
  return <div className={s.finder}>
    <ForeverSearch id="raid-search" label={c.search} placeholder={c.hint} value={query} onChange={e => search(e.target.value)} />
    <details className={s.filters}>
      <summary>{g.filter}</summary>
      <RaidGearFields lang={lang} value={gear} change={value => { setGear(value); show(6); }} />
    </details>
    {active && <div className={s.results}>
      <div aria-live="polite">
        {!matches.length && <p>{gear.player ? g.empty : c.empty}</p>}
        {matches.slice(0, limit).map(row =>
          <Link href={row.href} key={row.href} prefetch={false}>
            {row.icon ? row.item ? <ForeverIcon src={row.icon} size={38} /> :
              // eslint-disable-next-line @next/next/no-img-element
              <img src={row.icon} alt="" width="44" height="44" /> : <LockKeyhole aria-hidden />}
            <span>{row.name[lang]}<small>{row.note}</small></span>
          </Link>)}
      </div>
      {matches.length > limit && <AtlasButton size="sm" onClick={() => show(limit + 12)}>{c.more}</AtlasButton>}
      <AtlasButton size="sm" onClick={() => { setGear(allGear); search(""); document.getElementById("raid-search")?.focus(); }}>{gear.player ? g.reset : c.clear}</AtlasButton>
    </div>}
  </div>;
}
