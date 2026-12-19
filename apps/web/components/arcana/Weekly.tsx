"use client";
import { accountCopy } from "./accountCopy";
import { useEffect, useState } from "react";
import { CalendarClock, Check, Minus, Plus } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import { regions, type Region } from "@/components/wow/forever/raids/resets";
import type { Edition, Hero } from "@/lib/arcana/model";
import { editWeek, regionOf, toggleKill, weekOf } from "@/lib/arcana/progress";
import { useWeekClock, type JournalView } from "@/lib/arcana/useJournal";
import styles from "./dashboard.module.css";
import s from "./progress.module.css";

export type RaidList = {slug:string; name:string; bosses:{id:string;name:string}[]}[];

export function SyncNotice({journal,ru}:{journal:JournalView;ru:boolean}) {
  if (journal.status==="ready") return null;
  if (journal.status==="loading" || journal.status==="saving") return <small role="status">{journal.status==="loading"
    ? accountCopy[ru?"ru":"en"].loading : accountCopy[ru?"ru":"en"].saving}</small>;
  return <div role="alert" className={styles.row}>
    {journal.status==="conflict" ? accountCopy[ru?"ru":"en"].conflict
      : journal.status==="full" ? accountCopy[ru?"ru":"en"].full
      : accountCopy[ru?"ru":"en"].failed}
    <AtlasButton onClick={journal.reload}>{accountCopy[ru?"ru":"en"].retry}</AtlasButton>
  </div>;
}

function VerifiedKills({id,ru,reset,now}:{id:string;ru:boolean;reset:number;now:number}) {
  const [mode,setMode] = useState("normal");
  const [result,setResult] = useState<{count:number;reset:number}|null>();
  useEffect(()=>{
    const controller = new AbortController();

    fetch("/api/wow/characters/"+id+"/weekly?difficulty="+mode,{cache:"no-store",signal:controller.signal})
      .then(async r=>{
        if (!r.ok) throw Error();
        const data = await r.json();
        if (!controller.signal.aborted) setResult(data);
      }).catch(()=>{if (!controller.signal.aborted) setResult(null);});
    return ()=>controller.abort();
  },[mode,id,reset]);
  return <div className={styles.row}>
    <AtlasSelect aria-label={accountCopy[ru?"ru":"en"].difficulty} value={mode} onChange={e=>{setResult(undefined);setMode(e.target.value);}}>
      <option value="raid-finder">LFR</option><option value="normal">{accountCopy[ru?"ru":"en"].normal}</option>
      <option value="heroic">{accountCopy[ru?"ru":"en"].heroic}</option><option value="mythic">{accountCopy[ru?"ru":"en"].mythic}</option>
    </AtlasSelect>
    <small role="status">Battle.net · {result===undefined?"…":result && Number.isInteger(result.count) && result.reset>now
      ? (accountCopy[ru?"ru":"en"].kills)+result.count
      : accountCopy[ru?"ru":"en"].unavailable}</small>
  </div>;
}

type Props = { hero:Hero; edition:Edition; journal:JournalView; ru:boolean; raids:RaidList; compact?:boolean };
export function Weekly({hero,edition,journal,ru,raids,compact}:Props) {
  const now = useWeekClock();
  const t = (en:string,russian:string)=>ru?russian:en;
  const book = journal.data[hero.id]??{};
  const region = regionOf(hero,book);
  const week = weekOf(hero,book,now);
  const retail = edition==="retail";
  const target = book.target??(retail?8:5);
  const busy = journal.status!=="ready";
  const date = new Date(week.reset).toLocaleString(ru?"ru":"en",{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZoneName:"short"});
  const label = retail?"Mythic+":t("Dungeons","Подземелья");
  const count = raids.flatMap(r=>r.bosses).filter(b=>week.kills.includes(b.id)).length;
  function adjust(delta:number) {
    void journal.save(hero.id,b=>editWeek(b,week,{runs:week.runs+delta}));
  }
  if (busy && journal.status!=="saving") return <SyncNotice journal={journal} ru={ru}/>;
  if (compact) {
    const total=raids.reduce((n,r)=>n+r.bosses.length,0);
    return <a className={s.summary} href="#weekly">
      <span>{label}<b>{week.runs} / {target}</b></span>
      <progress aria-label={label} max={target} value={Math.min(target,week.runs)}/>
      <span>{t("Raid bosses","Боссы рейдов")}<b>{count} / {total}</b></span>
      <progress aria-label={t("Raid bosses","Боссы рейдов")} max={total||1} value={count}/>
      <small><CalendarClock size={17} aria-hidden/> {t("Reset","Сброс")} · {date}</small>
    </a>;
  }
  const previous = book.weeks?.filter(w=>w.reset<=now)??[];
  return <>
    <div className={styles.row}>
      <CalendarClock size={20} aria-hidden/>
      <span>{t("Next reset","Следующий сброс")} · {date}</span>
      {retail?<b>{region}</b>:<AtlasSelect value={region} aria-label={t("Region","Регион")} disabled={busy}
        onChange={e=>{const region=e.target.value as Region;void journal.save(hero.id,b=>({...b,region}));}}>
        {Object.keys(regions).map(id=><option key={id}>{id}</option>)}
      </AtlasSelect>}
      <SyncNotice journal={journal} ru={ru}/>
    </div>
    <p>{t("Track your own runs and boss kills. Marks reset weekly for each character.","Отмечайте походы и победы над боссами вручную. У каждого героя свой недельный прогресс.")}</p>
    <div className={styles.grid}>
      <div className={styles.entry}>
        <h3>{label} · {week.runs}/{target}</h3>
        <progress value={Math.min(target,week.runs)} max={target} aria-label={label}/>
        <div className={styles.row}>
          <AtlasButton size="sm" disabled={busy||!week.runs} aria-label={t("Undo run","Отменить поход")} onClick={()=>adjust(-1)}><Minus size={16}/></AtlasButton>
          <AtlasButton size="sm" disabled={busy||week.runs>=999} onClick={()=>adjust(1)} icon={<Plus size={16}/>}>{t("Add run","Добавить поход")}</AtlasButton>
          <label>{t("Goal","Цель")} <AtlasSelect value={target} disabled={busy} onChange={e=>{
            const target = Number(e.target.value);
            void journal.save(hero.id,b=>({...b,target}));
          }}>{[1,2,3,4,5,6,7,8,10,12,15,20].map(n=><option key={n}>{n}</option>)}</AtlasSelect></label>
        </div>
      </div>
      {retail && <div className={styles.entry}>
        <h3>{t("Great Vault","Великое хранилище")}</h3>
        <AtlasButton aria-pressed={week.vault} disabled={busy} icon={week.vault?<Check size={18}/>:undefined}
          onClick={()=>void journal.save(hero.id,b=>editWeek(b,week,{vault:!week.vault}))}>
          {week.vault?t("Reward collected","Награда получена"):t("Mark reward collected","Отметить получение награды")}
        </AtlasButton>
      </div>}
    </div>
    {raids.map(raid=>{
      const done = raid.bosses.filter(b=>week.kills.includes(b.id)).length;
      return <section className={s.raid} key={raid.slug}>
        <div className={styles.row}>
          <h3><a href={(ru?"/ru":"")+(retail?"/wow/raids/":"/wow/forever/raids/")+raid.slug}>{raid.name}</a> · {done}/{raid.bosses.length}</h3>
          {raid.slug==="venomous-abyss" && <VerifiedKills now={now} key={hero.id+week.reset} id={hero.id} reset={week.reset} ru={ru}/>}
        </div>
        <progress aria-label={raid.name} max={raid.bosses.length} value={done}/>
        <div className={s.bosses}>{raid.bosses.map(boss=>{
          const marked = week.kills.includes(boss.id);
          return <button type="button" disabled={busy} key={boss.id} aria-pressed={marked}
            onClick={()=>void journal.save(hero.id,b=>toggleKill(b,week,boss.id))}>
            <span aria-hidden>{marked && <Check size={15}/>}</span>{boss.name}
          </button>;
        })}</div>
      </section>;
    })}
    {previous.length>0 && <details className={s.raid}>
      <summary>{t("Previous weeks","Предыдущие недели")}</summary>
      {previous.map(w=><p key={w.reset}>{new Date(w.reset-1).toLocaleDateString(ru?"ru":"en")} · {label} {w.runs} · {t("Bosses","Боссы")} {w.kills.length}
        {w.vault && t(" · Vault collected"," · Награда получена")}</p>)}
    </details>}
  </>;
}
