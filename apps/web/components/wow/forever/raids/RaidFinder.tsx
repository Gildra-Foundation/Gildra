"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import type { Lang } from "@/lib/i18n-paths";
import { ForeverSearch } from "../shared/ForeverFilters";
import { raidSearch, type RaidSearchFields } from "./raidSearch";
import { RaidGearFields } from "./RaidGearFields";
import { updateGuide, useLootQuery } from "../guideQuery";
import { selectedGear, matchesGear } from "./gearFilter";
import { gearCopy } from "./gearCopy";
import { catalogCopy } from "./catalogCopy";
import s from "./catalog.module.css";

export type RaidResult = RaidSearchFields & { href: string; icon?: string };

export function RaidFinder({ lang, entries }: { lang: Lang; entries: RaidResult[] }) {
  const params = useLootQuery();
  const query = params.get("q") ?? "";
  const [limit, show] = useState(6);
  const c = catalogCopy[lang];
  const gear = selectedGear(params);
  const g = gearCopy[lang];
  const active = Boolean(query.trim() || gear.player);
  const id = /^#?(\d+)$/.exec(query.trim())?.[1];
  const match = raidSearch(query);
  const matches = active ? entries.filter(row =>
    (!gear.player || (row.item && matchesGear(row.item, gear))) && match(row)) : [];
  function search(text: string) {
    updateGuide({ q: text });
    show(6);
  }
  return <div className={s.finder}>
    <div className={s.fields}>
      <ForeverSearch id="raid-search" label={c.search} placeholder={c.hint} value={query} onChange={e => search(e.target.value)} />
      <RaidGearFields lang={lang} value={gear} change={value => { updateGuide(value); show(6); }} />
    </div>
    {active && <div className={s.results}>
      <div aria-live="polite">{!matches.length && <p>{gear.player ? g.empty : c.empty}</p>}</div>
      {!!matches.length && <ul>{matches.slice(0, limit).map(row => <li key={row.href}>
        <Link href={row.item && gear.player ? row.href.replace("#loot", "&player=" + gear.player + (gear.spec ? "&spec=" + gear.spec : "") + "#loot") : row.href} prefetch={false}>
          {row.icon ? <Image src={row.icon} alt="" width={36} height={36} unoptimized /> : <LockKeyhole aria-hidden />}
          <span>{row.name[lang]}<small>{row.note}{id && " · #" + id}</small></span>
        </Link></li>)}</ul>}
      <div className={s.choices}>
        {matches.length > limit && <AtlasButton size="sm" onClick={() => show(limit + 12)}>{c.more}</AtlasButton>}
        <AtlasButton size="sm" onClick={() => { updateGuide({ q: "", player: "", spec: "" }); show(6); document.getElementById("raid-search")?.focus(); }}>{gear.player ? g.reset : c.clear}</AtlasButton>
      </div>
    </div>}
  </div>;
}
