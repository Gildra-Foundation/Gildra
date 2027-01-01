"use client";
import { foreverSimulator, visualCopy } from "./visualCopy";
import { Skeleton } from "./Skeleton";
import { useState, type FormEvent } from "react";
import { AtlasField, AtlasInput, AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { foreverClasses } from "@/lib/data/wow/foreverRoster";
import { importHero, type Edition } from "@/lib/arcana/model";
import { useArcana, updateAccount } from "@/lib/arcana/store";
import { HeroPortrait } from "./HeroPortrait";
import { AtlasTooltip } from "@gildra/atlas-ui/AtlasTooltip";
import { ArrowUpRight, Crown, Pin, RefreshCw, Search, Trash2 } from "lucide-react";
import { weekOf } from "@/lib/arcana/progress";
import { useWeekClock, type JournalView } from "@/lib/arcana/useJournal";
import { guideSlot } from "@/lib/wow/guideSlot";
import { SyncNotice } from "./Weekly";
import type { RosterHero } from "./useRoster";
import s from "./roster.module.css";

import { useRoster, selection } from "./useRoster";

export function Characters({edition,ru,journal}:{edition:Edition;ru:boolean;journal:JournalView}) {
  const {account,status} = useArcana();
  const t = (en:string,russian:string)=>ru?russian:en;
  const [invalid,setInvalid] = useState(false);
  const forever = edition==="forever";
  const {heroes,warning,retry} = useRoster(edition,ru);
  async function upload(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("profile");
    setInvalid(false);
    try {
      if (!(file instanceof File) || file.size>250*1024) throw Error();
      const hero = importHero(JSON.parse(await file.text()),String(data.get("realm")));
      if (account.imports.some(h=>h.id===hero.id) && !confirm(t("Replace this export?","Заменить этот импорт?"))) return;
      if (await updateAccount(a=>({...a,forever:hero,imports:[hero,...a.imports.filter(h=>h.id!==hero.id)]}))) form.reset();
    } catch { setInvalid(true); }
  }

  const [query,search]=useState("");
  const [filter,choose]=useState("");
  const [sort,order]=useState("level");
  const now=useWeekClock();
  const slot=!forever && guideSlot(window.location.search);
  const lang=ru?"ru":"en";
  const className=(h:RosterHero)=>foreverClasses.find(c=>c.slug===h.className)?.name[lang]??h.className;
  const classes=[...new Set(heroes?.map(className))].sort((a,b)=>a.localeCompare(b,lang));
  const groups=new Map<string,RosterHero[]>();
  const pinned=(h:RosterHero)=>!!journal.data[h.id]?.pinned;
  for (const h of heroes??[]) {
    if (filter && className(h)!==filter) continue;
    if (![h.name,h.realm,className(h),h.spec].join(" ").toLowerCase().includes(query.trim().toLowerCase())) continue;
    const group=groups.get(h.realm)??[];
    group.push(h);
    groups.set(h.realm,group);
  }
  const compare=(a:RosterHero,b:RosterHero)=>Number(pinned(b))-Number(pinned(a)) ||
    (sort==="level"?(b.level??0)-(a.level??0):0) || a.name.localeCompare(b.name,lang);
  const synced=journal.status==="ready"||journal.status==="saving";
  return <>
    {!heroes && <Skeleton ru={ru} variant="roster"/>}
    {warning && <AtlasButton onClick={retry}>{t("Some regions are unavailable. Retry","Часть регионов недоступна. Повторить")}</AtlasButton>}
    {heroes && <div className={s.tools} data-forever={forever||undefined}>
      <AtlasInput type="search" icon={<Search size={18}/>} value={query} onChange={e=>search(e.target.value)}
        placeholder={t("Search by name or realm","Поиск по имени или серверу")} aria-label={t("Search characters","Поиск персонажей")}/>
      <AtlasSelect aria-label={t("Class","Класс")} value={filter} onChange={e=>choose(e.target.value)}>
        <option value="">{t("All classes","Все классы")}</option>
        {classes.map(c=><option key={c}>{c}</option>)}
      </AtlasSelect>
      <AtlasSelect aria-label={t("Sort by","Сортировка")} value={sort} onChange={e=>order(e.target.value)}>
        <option value="level">{t("Highest level","По уровню")}</option>
        <option value="name">{t("Name A–Z","По имени")}</option>
      </AtlasSelect>
      {forever?<AtlasButton onClick={()=>document.getElementById("realm")?.focus()}>+ {t("Import","Импорт")}</AtlasButton>:
        <AtlasTooltip content={t("Refresh Battle.net roster","Обновить список Battle.net")}><AtlasButton aria-label={t("Refresh Battle.net","Обновить Battle.net")} onClick={()=>{choose("");retry();}}><RefreshCw size={17}/></AtlasButton></AtlasTooltip>}
    </div>}
    <SyncNotice journal={journal} ru={ru}/>
    {!forever && !warning && heroes?.length===0 && <p>{t("No characters found.","Персонажей нет.")}</p>}
    {!!heroes?.length && !groups.size && <p role="status">{t("No matches","Нет совпадений")} · <AtlasButton onClick={()=>{search("");choose("");}}>{t("Clear filters","Сбросить фильтры")}</AtlasButton></p>}
    {[...groups].map(([realm,group])=><section key={realm} className={s.realm}>
      <h3>{realm}</h3>
      <div className={s.grid}>{group.sort(compare).map(h=>{
        const active=account[edition]?.id===h.id;
        const href=(ru?"/ru":"")+(forever?"/account/forever/characters/"+h.id:"/wow/characters/"+h.id+(slot?"?lootSlot="+slot+"#upgrades":""));
        const book=journal.data[h.id]??{};
        const week=weekOf(h,book,now);
        const stats=book.history?.[0];
        const target=book.target??(forever?5:8);
        const pin=(book.pinned?t("Unpin ","Открепить "):t("Pin ","Закрепить "))+h.name;
        const remove=t("Remove ","Удалить ")+h.name;
        const ilvl=h.ilvl||stats?.ilvl;
        return <article key={h.id} className={s.card} data-character-card data-active={active||undefined}>
          <div className={s.head}>
            <a href={href} className={s.link} aria-label={h.name}>
              <HeroPortrait hero={h} ru={ru} size={36} linked/>
              <span><strong>{h.name} {active && <Crown size={16} aria-hidden/>}</strong>
              <small>{[h.level,h.spec,className(h)].filter(Boolean).join(" · ")}</small></span>
            </a>
            <AtlasTooltip content={pin}><AtlasButton variant="ghost" size="sm" disabled={journal.status!=="ready"} aria-pressed={pinned(h)} aria-label={pin}
              onClick={()=>void journal.save(h.id,b=>({...b,pinned:!b.pinned}))}><Pin size={17} fill={pinned(h)?"currentColor":"none"}/></AtlasButton></AtlasTooltip>
          </div>
          <small>{[h.race,h.faction,ilvl?t("iLvl ","Ур. пр. ")+ilvl:null,!forever&&stats?.rating?"M+ "+Math.round(stats.rating):null].filter(Boolean).join(" · ")}</small>
          {synced && <div className={s.week}>
            <span>{forever?t("Runs","Походы"):"Mythic+"} · {week.runs}/{target}</span>
            <span>{t("Bosses","Боссы")} · {week.kills.length}</span>
            <progress aria-label={h.name} max={target} value={Math.min(target,week.runs)}/>
          </div>}
          <div className={s.actions}>
            <AtlasButton size="sm" disabled={status!=="ready"||active} onClick={()=>void updateAccount(a=>({...a,[edition]:selection(h)}))}>
              {active?t("Main character","Основной персонаж"):t("Set as main","Выбрать основным")}
            </AtlasButton>
            {h.armory && <AtlasTooltip content={t("Blizzard Armory","Оружейная Blizzard")}><a aria-label={t("Armory","Оружейная")+" · "+h.name} href={h.armory} target="_blank" rel="noreferrer"><ArrowUpRight size={20}/></a></AtlasTooltip>}
            {forever && <AtlasTooltip content={remove}><AtlasButton variant="ghost" size="sm" aria-label={remove} disabled={status!=="ready"} onClick={()=>{
              if (confirm(t("Remove this import, its builds and favorites?","Удалить импорт, билды и избранное героя?")))
                void updateAccount(a=>({...a,imports:a.imports.filter(i=>i.id!==h.id),forever:active?undefined:a.forever,
                  builds:a.builds.filter(i=>i.hero!==h.id),favorites:a.favorites.filter(i=>i.hero!==h.id)}));
            }}><Trash2 size={16}/></AtlasButton></AtlasTooltip>}
          </div>
        </article>;
      })}</div>
    </section>)}
    {forever && <form id="import" onSubmit={upload}>
      <h3>{t("Import from WoWSims","Импорт из WoWSims")}</h3>
      <p><a href={foreverSimulator} target="_blank" rel="noopener noreferrer">WoWSims Forever ↗</a>{" "}{visualCopy[lang].exportSteps}</p>
      <AtlasField label={t("Realm","Сервер")} htmlFor="realm"><AtlasInput id="realm" name="realm" required maxLength={64}/></AtlasField>
      <AtlasField label="WoWSims JSON" htmlFor="profile" hint={t("The whole export is stored in your private account. Use a named player with equipment, rotation and encounter settings. Up to 250 KiB.","Весь файл сохранится в вашем аккаунте. Нужен герой с именем, экипировкой, ротацией и настройками боя. До 250 КиБ.")}>
        <input id="profile" type="file" name="profile" accept=".json,application/json" required/>
      </AtlasField>
      {invalid && <span role="alert">{t("Check the player name, class, gear and file size.","Проверьте имя, класс, экипировку и размер файла.")}</span>}
      <AtlasButton type="submit" variant="primary" disabled={status!=="ready"}>{t("Import and set as main","Импортировать и выбрать")}</AtlasButton>
    </form>}
  </>;
}
