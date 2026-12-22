"use client";
import { Skeleton } from "./Skeleton";
import { useState } from "react";
import { Crown, Pin, Search } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasSelect, AtlasInput } from "@gildra/atlas-ui/AtlasField";
import { foreverClasses } from "@/lib/data/wow/foreverRoster";
import type { Edition } from "@/lib/arcana/model";
import { weekOf } from "@/lib/arcana/progress";
import { useArcana, updateAccount } from "@/lib/arcana/store";
import { useWeekClock, type JournalView } from "@/lib/arcana/useJournal";
import { HeroPortrait } from "./HeroPortrait";
import { useRoster, selection } from "./useRoster";
import { SyncNotice } from "./Weekly";
import styles from "./dashboard.module.css";
import s from "./progress.module.css";

export function Alts({edition,ru,journal}:{edition:Edition;ru:boolean;journal:JournalView}) {
  const t = (en:string,russian:string)=>ru?russian:en;
  const {account,status}=useArcana();
  const {heroes,warning,retry}=useRoster(edition,ru);
  const [query,search]=useState("");
  const [filter,show]=useState("all");
  const [sort,order]=useState("level");
  const now=useWeekClock();
  const retail=edition==="retail";
  const busy=status!=="ready" || journal.status!=="ready";
  const rows=heroes?.map(hero=>{
    const book=journal.data[hero.id]??{};
    const week=weekOf(hero,book,now);
    const cls=foreverClasses.find(c=>c.id===hero.classId||c.slug===hero.className);
    const name=cls?.name[ru?"ru":"en"]??hero.className;
    return {hero,name,week,ilvl:book.history?.[0]?.ilvl,target:book.target??(retail?8:5),pinned:!!book.pinned,main:account[edition]?.id===hero.id};
  }).filter(({hero,name,week,target,pinned})=>
    [hero.name,name,hero.realm].join(" ").toLowerCase().includes(query.trim().toLowerCase()) &&
    (filter==="all" || (filter==="pinned"?pinned:week.runs<target))
  ).sort((a,b)=>Number(b.pinned)-Number(a.pinned) ||
    (sort==="level"?(b.hero.level??0)-(a.hero.level??0):sort==="runs"?b.week.runs-a.week.runs:sort==="bosses"?b.week.kills.length-a.week.kills.length:0) ||
    a.hero.name.localeCompare(b.hero.name,ru?"ru":"en"));
  return <>
    <SyncNotice journal={journal} ru={ru}/>
    {warning && <AtlasButton onClick={retry}>{t("Some regions are unavailable. Retry","Часть регионов недоступна. Повторить")}</AtlasButton>}
    {!heroes && <Skeleton ru={ru} variant="list"/>}
    {heroes?.length===0 && <a href="#characters">{t("Manage characters","Управление персонажами")} →</a>}
    {!!heroes?.length && ["ready","saving"].includes(journal.status) && <>
      <div className={styles.row}>
        <AtlasInput icon={<Search size={16}/>} value={query} onChange={e=>search(e.target.value)}
          aria-label={t("Search characters","Поиск персонажей")} placeholder={t("Name, class, realm","Имя, класс, сервер")}/>
        <AtlasSelect aria-label={t("Show","Показать")} value={filter} onChange={e=>show(e.target.value)}>
          <option value="all">{t("All characters","Все герои")}</option>
          <option value="pinned">{t("Pinned","Закреплённые")}</option>
          <option value="todo">{t("Below run goal","Цель походов не выполнена")}</option>
        </AtlasSelect>
        <AtlasSelect value={sort} aria-label={t("Sort by","Сортировка")} onChange={e=>order(e.target.value)}>
          <option value="level">{t("Level","Уровень")}</option>
          <option value="name">{t("Name","Имя")}</option>
          <option value="runs">{t("Runs","Походы")}</option>
          <option value="bosses">{t("Bosses","Боссы")}</option>
        </AtlasSelect>
      </div>
      {!rows?.length && <p>{t("No matches","Нет совпадений")}</p>}
      <div className={s.list}>{rows?.map(({hero,name,week,ilvl,target,pinned,main})=>
        <article className={s.alt} key={hero.id} data-main={main||undefined}>
          <div className={styles.row}>
            <HeroPortrait hero={hero} ru={ru} size={36}/>
            <div><h3>{hero.name} {main && <Crown size={16} aria-hidden/>}</h3>
            <small>{[name,hero.level,hero.realm,ilvl?"iLvl "+ilvl:""].filter(Boolean).join(" · ")}</small></div>
          </div>
          <div>
            <b>{retail?"Mythic+":t("Runs","Походы")} · {week.runs}/{target}</b>
            <progress aria-label={hero.name} max={target} value={Math.min(week.runs,target)}/>
            <small>{t("Raid bosses","Боссы рейдов")} · {week.kills.length} {retail && (week.vault?t(" · Vault claimed"," · Награда получена"):t(" · Vault unmarked"," · Награда не отмечена"))}</small>
          </div>
          <div className={styles.row}>
            <AtlasButton size="sm" disabled={busy} aria-pressed={pinned} aria-label={(pinned?t("Unpin ","Открепить "):t("Pin ","Закрепить "))+hero.name}
              onClick={()=>void journal.save(hero.id,b=>({...b,pinned:!b.pinned}))}>
              <Pin size={16} fill={pinned?"currentColor":"none"}/>
            </AtlasButton>
            <AtlasButton size="sm" disabled={busy} onClick={async ()=>{
              if (main || await updateAccount(a=>({...a,[edition]:selection(hero)}))) location.hash="weekly";
            }}>{main?t("This week","Неделя"):t("Set as main","Выбрать основным")}</AtlasButton>
          </div>
        </article>
      )}</div>
    </>}
  </>;
}
