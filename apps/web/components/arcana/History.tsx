"use client";
import { useEffect, useRef, useState } from "react";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import { foreverWireSlots, retailSlots } from "@/lib/wow/gear/slots";
import type { CharacterAuditSnapshot } from "@/lib/wow/characterAudit";
import type { Edition, Hero } from "@/lib/arcana/model";
import { validSnapshot, recordChange, type Snapshot, type Stats } from "@/lib/arcana/progress";
import type { JournalView } from "@/lib/arcana/useJournal";
import { slotRu } from "./Gear";
import { SyncNotice } from "./Weekly";
import styles from "./dashboard.module.css";

function buildId(value:unknown) {
  if (typeof value!=="string") return 0;
  let id=0;
  for (const c of value) id=(Math.imul(id,31)+c.charCodeAt(0))>>>0;
  return id;
}
type Player = {level?:number; talentsString?:string; equipment?:{items?:{id?:number}[]}};
function readStats(edition:Edition, hero:Hero, audit?:CharacterAuditSnapshot|null):Stats|undefined {
  if (edition==="retail") {
    if (audit?.source!=="battle-net" || audit.slug!==hero.id) return;
    const {level,itemLevel,mythicRating}=audit.character;
    return {level,ilvl:itemLevel,rating:mythicRating||0,
      gear:retailSlots.map(slot=>audit.gear.find(item=>item.slotType===slot)?.itemId??0),
      build:buildId(audit.activeTalentLoadout)};
  }
  const profile=hero.profile as {raid?:{parties?:{players?:Player[]}[]};player?:Player}|undefined;
  const player=profile?.raid?.parties?.[0]?.players?.[0]??profile?.player;
  if (!player) return;
  return {level:Number(player.level)||hero.level||0,ilvl:0,rating:0,build:buildId(player.talentsString),
    gear:foreverWireSlots.map((_,i)=>Number(player.equipment?.items?.[i]?.id)||0)};
}

export function useHistory(edition:Edition,hero:Hero|undefined,audit:CharacterAuditSnapshot|null|undefined,journal:JournalView) {
  const seen=useRef("");
  const {status,data,save}=journal;
  useEffect(()=>{
    if (!hero || status!=="ready") return;
    const stats=readStats(edition,hero,audit);
    if (!stats || !validSnapshot({...stats,at:Date.now()})) return;
    // A broadcast from a newer tab must never replay this tab's old profile.
    const key=hero.id+JSON.stringify(stats);
    if (seen.current===key) return;
    seen.current=key;
    const history=data[hero.id]?.history??[];
    const next=recordChange(history,stats,Date.now());
    if (history!==next) void save(hero.id,b=>({...b,history:next})).then(ok=>{
      if (!ok && seen.current===key) seen.current="";
    });
  },[hero,edition,audit,data,status,save]);
}

export function History({hero,edition,ru,journal,compact}:{compact?:boolean;hero:Hero;edition:Edition;ru:boolean;journal:JournalView}) {
  const [selected,select]=useState("");
  const t=(en:string,russian:string)=>ru?russian:en;
  const history=journal.data[hero.id]?.history??[];
  const [latest,...older]=history;
  const previous=older.find(s=>String(s.at)===selected)??older[0];
  const format=new Intl.DateTimeFormat(ru?"ru":"en",{dateStyle:"medium",timeStyle:"medium"});
  const metrics=(s:Snapshot)=>[s.level||null,s.ilvl||null,s.rating||null,s.gear.filter(Boolean).length];
  const labels=[t("Level","Уровень"),t("Item level","Уровень предметов"),"Mythic+",t("Equipped","Занято слотов")];
  function changes(now:Snapshot,before?:Snapshot) {
    if (!before) return t("First snapshot","Первый снимок");
    const past=metrics(before);
    const lines=metrics(now).map((value,i)=>{
      const old=past[i];
      if (value===old) return "";
      return labels[i]+" "+(old??"—")+" → "+(value??"—");
    });
    if (now.build!==before.build) lines.push(t("Talents","Таланты"));
    now.gear.forEach((id,i)=>{
      if (id!==before.gear[i]) lines.push((ru?slotRu:foreverWireSlots)[i]);
    });
    return lines.filter(Boolean).join(" · ") || t("No changes","Без изменений");
  }
  if (compact && latest) return <>
    <dl className={styles.stats}>{metrics(latest).map((value,i)=>value!==null &&
      <div key={i}><dt>{labels[i]}</dt><dd>{value}</dd></div>)}</dl>
    <p>{format.format(latest.at)} · {changes(latest,older[0])}</p>
  </>;
  return <>
    <SyncNotice journal={journal} ru={ru}/>
    <p>{edition==="retail"?t("Changes are recorded when you open this character in My Arcana.","Изменения записываются при открытии героя в кабинете."):
      t("Import a new WoWSims export for this character to track changes.","Чтобы отследить изменения, импортируйте новый файл WoWSims этого героя.")} {t("Last 24 snapshots.","Хранятся последние 24 снимка.")}</p>
    {!latest && journal.status==="ready" && <p>{t("Waiting for profile data.","Ожидаем данные профиля.")}</p>}
    {latest && <>
      {previous && <div className={styles.row}>
        <label htmlFor="compare">{t("Compare with","Сравнить с")}</label>
        <AtlasSelect id="compare" value={previous.at} onChange={e=>select(e.target.value)}>
          {older.map(s=><option key={s.at} value={s.at}>{format.format(s.at)}</option>)}
        </AtlasSelect>
      </div>}
      <div className={styles.grid}>{metrics(latest).map((value,i)=>value!==null &&
        <div className={styles.entry} key={i}><small>{labels[i]}</small><h3>{value}</h3></div>)}</div>
      {previous && <p>{changes(latest,previous)}</p>}
      <h3>{t("Timeline","Хронология")}</h3>
      {history.map((s,i)=><div className={styles.row} key={s.at}>
        <time dateTime={new Date(s.at).toISOString()}>{format.format(s.at)}</time>
        <span>{changes(s,history[i+1])}</span>
      </div>)}
    </>}
  </>;
}
