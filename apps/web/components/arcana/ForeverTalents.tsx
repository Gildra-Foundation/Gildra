"use client";
import { useEffect, useState } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasTooltip } from "@gildra/atlas-ui/AtlasTooltip";
import { ForeverCalculator } from "../wow/forever/talents/ForeverCalculator";
import { decodeBuild, emptyBuild, validateBuild } from "@/lib/forever/talents/engine";
import type { TalentClass } from "@/lib/forever/talents/types";
import type { Hero } from "@/lib/arcana/model";
import { useArcana, updateAccount } from "@/lib/arcana/store";
import { Skeleton } from "./Skeleton";
import { accountCopy } from "./accountCopy";
import s from "./foreverTools.module.css";

type Data = { cls: TalentClass; snapshot: string };
type Player = { talentsString?: unknown };
type Props = { hero: Hero; ru: boolean };

function importedBuild(hero: Hero, cls: TalentClass) {
  const profile = hero.profile as { raid?: { parties?: { players?: Player[] }[] }; player?: Player };
  const player = profile.raid?.parties?.[0]?.players?.[0] ?? profile.player;
  const build = emptyBuild();
  if (hero.level && hero.level > 0 && hero.level <= 60) build.level = hero.level;
  const text = player?.talentsString;
  if (!text) return build;
  if (typeof text !== "string" || !/^\d*(-\d*){0,2}$/.test(text)) return null;
  // WoWSims omits trailing zeros in each tree. Never apply a partial or illegal import.
  for (const [index, digits] of text.split("-").entries()) {
    const nodes = cls.trees[index].nodes;
    if (digits.length > nodes.length) return null;
    for (const [i, digit] of [...digits].entries()) {
      if (digit !== "0") build.ranks[nodes[i].id] = Number(digit);
    }
  }
  return validateBuild(cls, build) ? null : build;
}

export default function ForeverTalents({hero,ru}: Props) {
  const [data,setData] = useState<Data | null>();
  const [attempt,retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/wow/forever/talents?class="+encodeURIComponent(hero.className), {signal: controller.signal})
      .then(async response => {
        if (!response.ok) throw Error();
        const result: Data = await response.json();
        if (!controller.signal.aborted) setData(result);
      }).catch(() => { if (!controller.signal.aborted) setData(null); });
    return () => controller.abort();
  }, [hero.className, attempt]);

  if (data === undefined) return <Skeleton variant="gear" ru={ru} />;
  if (!data) return <div role="alert">
    <p>{ru ? "Не удалось загрузить таланты." : "Could not load talents."}</p>
    <AtlasButton onClick={() => {setData(undefined); retry(n => n + 1);}}>{ru ? "Повторить" : "Retry"}</AtlasButton>
  </div>;
  return <Editor hero={hero} ru={ru} {...data} />;
}

function Editor({hero,ru,cls,snapshot}: Props & Data) {
  const {account,status} = useArcana();
  const builds = account.builds.filter(b=>b.hero===hero.id);
  const [selected,select] = useState("");
  const lang = ru ? "ru" : "en";
  const copy = accountCopy[lang];
  const saved = builds.find(b=>b.href===selected);
  const imported = importedBuild(hero,cls);
  const parsed = saved ? decodeBuild(cls,snapshot,new URL(saved.href,location.origin).searchParams.get("build"))
    : {build: imported ?? emptyBuild(), error:null};
  return <div className={s.tools}>
    {builds.length > 0 && <div className={s.saved}>
      <button type="button" aria-pressed={!saved} onClick={()=>select("")}>{ru?"Из профиля":"From profile"}</button>
      {builds.map(b=><div key={b.href}>
        <AtlasTooltip content={ru?"Открыть в калькуляторе":"Open in calculator"}>
          <button type="button" aria-pressed={saved===b} onClick={()=>select(b.href)}>{b.title}</button>
        </AtlasTooltip>
        <AtlasTooltip content={copy.remove}>
          <button type="button" aria-label={copy.remove+" · "+b.title} disabled={status!=="ready"}
            onClick={()=>void updateAccount(a=>({...a,builds:a.builds.filter(x=>x.hero!==hero.id || x.href!==b.href)}))}>×</button>
        </AtlasTooltip>
      </div>)}
    </div>}
    <section className={s.surface} data-arcana-editor data-forever-calculator={cls.slug}>
      <h3>{copy.calculator} · {hero.name}</h3>
      {!saved && !imported && <p role="status">{ru?"Таланты из экспорта не подходят этому дереву. Открыт пустой билд.":"The exported talents do not match this tree. Starting with an empty build."}</p>}
      <ForeverCalculator key={saved?.href ?? "profile"} character={hero} cls={cls} snapshot={snapshot}
        lang={lang} initial={parsed.build} initialError={parsed.error} />
    </section>
  </div>;
}
