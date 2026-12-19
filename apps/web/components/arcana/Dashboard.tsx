"use client";
import { useEffect, useState } from "react";
import { signIn, signOut } from "next-auth/react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { MaterialPlaque } from "@/components/wow/shared/material/MaterialPlaque";
import { accountPath, type Edition } from "@/lib/arcana/model";
import { reloadAccount, updateAccount, useArcana } from "@/lib/arcana/store";
import { Alts } from "./Alts";
import { History, useHistory } from "./History";
import { Characters } from "./Characters";
import { RetailGear, ForeverGear, useSnapshot } from "./Gear";
import { RetailBuilds, ForeverBuilds } from "./Builds";
import { HeroPortrait, SectionIcon } from "./HeroPortrait";
import { foreverClasses } from "@/lib/data/wow/foreverRoster";
import { accountLink } from "./accountLink";
import { Weekly, type RaidList } from "./Weekly";
import { useJournal } from "@/lib/arcana/useJournal";
import styles from "./dashboard.module.css";

const sections = {
  overview:["Overview","Обзор"], characters:["Characters","Персонажи"],
  alts:["Alts","Альты"], weekly:["Weekly progress","Неделя"], history:["History","История"], gear:["Gear","Экипировка"], builds:["Builds","Билды"], favorites:["Favorites","Избранное"], settings:["Settings","Настройки"]
};
export function Dashboard({ lang, version, raids }: {raids:Record<Edition,RaidList>;lang:"en"|"ru"; version?:Edition}) {
  const { account, status, error } = useArcana();
  const edition = version ?? account.edition;
  const hero = account[edition];
  const ru = lang === "ru";
  const prefix = ru ? "/ru" : "";
  const t = (en:string, russian:string) => ru ? russian : en;
  const [tab,setTab] = useState("overview");
  useEffect(()=>{
    function read() {
      const hash = location.hash.slice(1);
      setTab(Object.hasOwn(sections,hash)?hash:"overview");
    }
    read();
    window.addEventListener("hashchange",read);
    window.addEventListener("popstate",read);
    return ()=>{ window.removeEventListener("hashchange",read); window.removeEventListener("popstate",read); };
  },[]);
  const snapshot = useSnapshot(edition==="retail"?hero:undefined,ru);
  const ready = status === "ready" || status === "saving";
  const journal = useJournal(edition,ready);
  useHistory(edition,status==="ready"?hero:undefined,snapshot,journal);
  const links = account.favorites.filter(item=>item.hero===hero?.id);
  const cls = foreverClasses.find(c=>edition==="forever"?c.slug===hero?.className:c.id===hero?.classId);
  const retailPath = "/wow/characters/"+hero?.id;
  const actions = edition==="forever" ? [
    ["/wow/forever/auction",t("Find upgrades","Подобрать экипировку"),hero?.name],
    ["/wow/forever/talent-calc/"+cls?.slug,t("Talent calculator","Калькулятор талантов"),cls?.name[lang]],
    ["/wow/forever/dungeons",t("Dungeon loot","Добыча в подземельях"),t("Browse dungeons","Все подземелья")],
  ] : [
    [retailPath+"#upgrades",t("Find upgrades","Подобрать экипировку"),hero?.name],
    [retailPath+"#talents",t("Compare builds","Сравнить билды"),snapshot?.specialization.specName],
    ["/wow/mythic-plus",t("Plan a run","Спланировать поход"),"Mythic+"],
  ];
  return <div className={styles.wrap} onClick={accountLink}>
    <div className={styles.row+" "+styles.versions}>
      {(["retail","forever"] as const).map(v=><a key={v} href={prefix+accountPath(v)} aria-current={v===edition?"page":undefined}>{v==="retail"?"Retail":"Forever"}</a>)}
    </div>
    <h1>My Arcana</h1>
    {hero && <div className={styles.identity}>
      <HeroPortrait hero={hero} ru={ru} size={64}/>
      <h3>{hero.name} · {hero.realm}</h3>
      <span>{cls?.name[lang]??hero.className} {hero.level}</span>
      <a href="#characters">{t("Switch character","Сменить персонажа")}</a>
    </div>}
    {ready && <nav className={styles.nav} aria-label="My Arcana">{Object.entries(sections).map(([key,title])=>
      <a href={"#"+key} key={key} aria-current={tab===key?"page":undefined}><SectionIcon section={key}/>{title[ru?1:0]}</a>)}</nav>}
    <MaterialPlaque key={tab} className={styles.panel} kit={edition==="forever"?"forever":"characters"}>
      {status==="guest" ? <>
        <h2>{t("Connect Battle.net","Подключите Battle.net")}</h2>
        <p>{t("Choose your Retail hero or import a Forever character. Keep builds and favorites with your account.","Выберите героя Retail или импортируйте персонажа Forever. Билды и избранное сохранятся в аккаунте.")}</p>
        <AtlasButton variant="primary" onClick={()=>void signIn("battlenet",{redirectTo:location.href})}>{t("Sign in with Battle.net","Войти через Battle.net")}</AtlasButton>
      </> : !ready && status!=="error" && <p role="status">{t("Loading account…","Загружаем аккаунт…")}</p>}
      {(status==="error" || error) && <div role="alert">
        <p>{error==="size"?t("Storage full. Remove an export or use a smaller file.","Недостаточно места. Удалите импорт или выберите файл поменьше."):error==="conflict"?t("Another tab saved changes. Reload before trying again.","В другой вкладке есть изменения. Обновите данные."):t("Account sync failed.","Не удалось синхронизировать аккаунт.")}</p>
        <AtlasButton onClick={reloadAccount}>{t("Reload","Обновить")}</AtlasButton>
      </div>}
      {ready && <>
        <h2>{sections[tab as keyof typeof sections][ru?1:0]}</h2>
        {hero && edition==="retail" && (tab==="overview" || tab==="gear") && <p role="status">{snapshot
          ? [snapshot.specialization.specName,snapshot.character.itemLevel && t("Item level ","Уровень предметов ")+snapshot.character.itemLevel,
            snapshot.character.mythicRating && "Mythic+ "+snapshot.character.mythicRating].filter(Boolean).join(" · ")
          : snapshot===null?t("Battle.net profile unavailable.","Профиль Battle.net недоступен."):t("Loading profile…","Загружаем профиль…")}</p>}
        {tab==="alts" && <Alts key={edition} edition={edition} ru={ru} journal={journal}/>}
        {tab==="history" && (hero?<History key={hero.id} hero={hero} edition={edition} ru={ru} journal={journal}/>:<a href="#characters">{t("Choose a character","Выбрать персонажа")}</a>)}
        {tab==="weekly" && (hero?<Weekly hero={hero} ru={ru} edition={edition} journal={journal} raids={raids[edition]}/>
          :<a href="#characters">{t("Choose a character","Выбрать персонажа")}</a>)}
        {tab==="builds" && (!hero?<a href="#characters">{t("Choose a character","Выбрать персонажа")}</a>
          :edition==="retail"?<RetailBuilds key={hero.id} hero={hero} snapshot={snapshot} ru={ru}/>:<ForeverBuilds hero={hero} ru={ru}/>)}
        {tab==="gear" && (!hero?<a href="#characters">{t("Choose a character","Выбрать персонажа")}</a>
          :edition==="retail"?<RetailGear id={hero.id} snapshot={snapshot} ru={ru}/>:<ForeverGear key={hero.id} hero={hero} ru={ru}/>)}
        {tab==="overview" && <>
          {hero && <Weekly compact hero={hero} ru={ru} edition={edition} journal={journal} raids={raids[edition]}/>}
          {!hero ? <a href="#characters">{edition==="forever"?t("Import a WoWSims character","Импортировать героя WoWSims"):t("Choose your Battle.net character","Выбрать героя Battle.net")} →</a>
            : <div className={styles.grid}>{actions.map(([path,title,detail])=>
                <a key={path} href={prefix+path} className={styles.entry}><small>{detail}</small><h3>{title} →</h3></a>)}</div>}
          {links.length>0 && <div className={styles.row}>{links.slice(-3).map(item=><a key={item.href} href={item.href}>{item.title}</a>)}</div>}
        </>}
        {tab==="characters" && <Characters key={edition} edition={edition} ru={ru}/>}
        {tab==="favorites" && <>
          {!links.length && <p>{t("Open the account menu on a guide or item page to save it here.","Добавьте гайд или предмет через меню аккаунта на его странице.")}</p>}
          {links.map(item=><div key={item.href} className={styles.row}><a href={item.href}>{item.title}</a>
            <AtlasButton disabled={status==="saving"} onClick={()=>void updateAccount(a=>({...a,favorites:a.favorites.filter(f=>f!==item)}))}>{t("Remove","Удалить")}</AtlasButton></div>)}
        </>}
        {tab==="settings" && <>
          <p>{t("Default edition","Версия по умолчанию")} · {account.edition==="forever"?"Forever":"Retail"}</p>
          <div className={styles.row}>
            {edition!==account.edition && <AtlasButton disabled={status==="saving"} onClick={()=>void updateAccount(a=>({...a,edition}))}>{t("Set as default","Использовать по умолчанию")}</AtlasButton>}
            {hero && <AtlasButton disabled={status==="saving"} onClick={()=>void updateAccount(a=>({...a,[edition]:undefined}))}>{t("Clear main character","Сбросить выбор героя")}</AtlasButton>}
            <a href={(ru?"":"/ru")+accountPath(edition)+"#settings"}>{t("Русский","English")}</a>
            <AtlasButton onClick={()=>void signOut({redirectTo:prefix+"/account"})}>{t("Sign out","Выйти")}</AtlasButton>
          </div>
        </>}
      </>}
    </MaterialPlaque>
  </div>;
}
