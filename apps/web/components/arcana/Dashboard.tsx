"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Skeleton } from "./Skeleton";
import { signIn, signOut } from "next-auth/react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { accountPath, type Edition } from "@/lib/arcana/model";
import { CalibrationPicker, useCharacterCalibration } from "@/lib/wow/gear/useAuctionCalibration";
import { accountCharacterTab, foreverEndpoint, retailCalibration, retailEndpoint, savedCalibration } from "@/lib/wow/gear/characterCalibration";
import { currentOwner, reloadAccount, updateAccount, useArcana } from "@/lib/arcana/store";
import { Alts } from "./Alts";
import { History, useHistory } from "./History";
import { Characters } from "./Characters";
import { ForeverEquipment } from "./ForeverEquipment";
import { RetailGear, useSnapshot } from "./Gear";
import { RetailBuilds, ForeverBuilds } from "./Builds";
import { HeroPortrait } from "./HeroPortrait";
import { SectionIcon } from "./SectionIcon";
import { foreverSimulator, visualCopy } from "./visualCopy";
import { Navigation } from "./Navigation";
import { foreverClasses } from "@/lib/data/wow/foreverRoster";
import { accountLink } from "./accountLink";
import { Weekly, type RaidList } from "./Weekly";
import { useJournal } from "@/lib/arcana/useJournal";
import styles from "./dashboard.module.css";

const sections = {
  overview:["Overview","Обзор"], characters:["Characters","Персонажи"],
  alts:["Alts","Альты"], weekly:["Weekly progress","Неделя"], history:["History","История"], gear:["Gear","Экипировка"], builds:["Builds","Билды"], favorites:["Favorites","Избранное"], settings:["Settings","Настройки"]
};
export function Dashboard({ lang, version, raids, characterId }: {raids:Record<Edition,RaidList>;lang:"en"|"ru"; version?:Edition;characterId?:string}) {
  const { account, status, error } = useArcana();
  const edition = version ?? account.edition;
  const hero = characterId ? account.imports.find(h=>h.id===characterId) : account[edition];
  const ru = lang === "ru";
  const prefix = ru ? "/ru" : "";
  const t = (en:string, russian:string) => ru ? russian : en;
  const [section,setTab] = useState("overview");
  const finder = edition === "forever" && section === "upgrades";
  const tab = finder ? "gear" : section;
  useEffect(()=>{
    function read() {
      const hash = location.hash.slice(1);
      setTab(Object.hasOwn(sections,hash) || (edition==="forever" && hash==="upgrades") ? hash : "overview");
    }
    read();
    window.addEventListener("hashchange",read);
    window.addEventListener("popstate",read);
    return ()=>{ window.removeEventListener("hashchange",read); window.removeEventListener("popstate",read); };
  },[edition]);
  const rosterPath=prefix+accountPath(edition)+"#characters";
  const detailPath=hero && prefix+(edition==="forever"?"/account/forever/characters/":"/wow/characters/")+hero.id;
  const snapshot = useSnapshot(edition==="retail"?hero:undefined,ru);
  const ready = status === "ready" || status === "saving";
  const selected = ready && !error && accountCharacterTab(tab) && hero;
  const saved = selected && edition==="forever" ? selected.profile : undefined;
  const savedRequest = useMemo(() => savedCalibration(saved),[saved]);
  const preparation = selected && edition==="retail" && snapshot?.slug===selected.id
    ? retailCalibration(snapshot,lang) : savedRequest;
  const calibration = useCharacterCalibration(edition==="retail" ? retailEndpoint : foreverEndpoint,
    preparation, currentOwner()+":"+edition+":"+hero?.id);
  const journal = useJournal(edition,ready);
  useHistory(edition,status==="ready"?hero:undefined,snapshot,journal);
  const links = account.favorites.filter(item=>item.hero===hero?.id);
  const cls = foreverClasses.find(c=>edition==="forever"?c.slug===hero?.className:c.id===hero?.classId);
  const retailPath = "/wow/characters/"+hero?.id;
  const actions = edition==="forever" ? [
    ["#upgrades",t("Find upgrades","Подобрать экипировку"),hero?.name],
    ["#builds",t("Talent calculator","Калькулятор талантов"),cls?.name[lang]],
    ["/wow/forever/dungeons",t("Dungeon loot","Добыча в подземельях"),t("Browse dungeons","Все подземелья")],
  ] : [
    [retailPath+"#upgrades",t("Find upgrades","Подобрать экипировку"),hero?.name],
    [retailPath+"#talents",t("Compare builds","Сравнить билды"),snapshot?.specialization.specName],
    ["/wow/mythic-plus",t("Plan a run","Спланировать поход"),"Mythic+"],
  ];
  const guest=status==="guest";
  const firstVisit=ready && !hero && tab==="overview";
  const gear=hero && (edition==="retail" ? <RetailGear id={hero.id} snapshot={snapshot} ru={ru}/> :
    <CalibrationPicker.Provider value={calibration}>
      <ForeverEquipment finder={finder} key={hero.id} hero={hero} ru={ru}/>
    </CalibrationPicker.Provider>);
  const profile=hero && [cls?.name[lang]??hero.className,hero.level,edition==="retail" && snapshot?.specialization.specName,hero.realm].filter(Boolean).join(" · ");
  // Before the first character: what the account gives, and the one thing to press.
  const gives = [
    ["weekly",t("Mythic+ goals, raid kills and the Great Vault","Цели Mythic+, убитые боссы и Великое хранилище")],
    ["alts",t("Every character's week in one list","Неделя всех персонажей одним списком")],
    ["gear",t("Better items for each slot and where to get them","Лучшие предметы в каждую ячейку и где их взять")],
    ["builds",t("Saved talent builds next to the active one","Сохранённые билды рядом с активным")],
    ["history",t("How item level, rating and talents changed","Как менялись уровень предметов, рейтинг и таланты")],
    ["favorites",t("Guides and items you saved","Сохранённые гайды и предметы")],
  ] as const;
  const intro = (guest || firstVisit) && <div className={styles.intro} data-guest={guest || undefined} data-import={edition==="forever" || undefined}>
    <p>{edition==="retail"
      ? guest
        ? t("Sign in with Battle.net, choose a character and select gear slots to find upgrades from the auction house, dungeons or raids.","Войдите через Battle.net, выберите персонажа и слоты экипировки. Ищите улучшения на аукционе, в подземельях или рейдах.")
        : t("Choose a character to see gear, talents and weekly progress.","Выберите персонажа, чтобы увидеть экипировку, таланты и прогресс недели.")
      : guest ? visualCopy[lang].foreverGuest : visualCopy[lang].foreverImport}</p>
    {guest
      ? <AtlasButton variant="primary" onClick={()=>void signIn("battlenet",{redirectTo:location.href})}>{t("Sign in with Battle.net","Войти через Battle.net")}</AtlasButton>
      : <a href="#characters">{edition==="forever"?t("Import a WoWSims character","Импортировать героя WoWSims"):t("Choose your Battle.net character","Выбрать героя Battle.net")}</a>}
    {edition==="forever" && <p className={styles.exportHelp}>
      <a href={foreverSimulator} target="_blank" rel="noopener noreferrer">WoWSims Forever ↗</a>{" "}
      {visualCopy[lang].exportSteps}
    </p>}
    <ul className={styles.gives}>{gives.filter(([id]) => edition === "retail" || (id !== "weekly" && id !== "alts" && id !== "history")).map(([id,text])=><li key={id}><SectionIcon section={id}/><h2>{sections[id][ru?1:0]}</h2><span>{text}</span></li>)}</ul>
    {guest && edition === "forever" && <nav className={styles.publicTools} aria-label={t("Without signing in", "Без входа")}>
      <Link href={prefix+"/wow/forever/auction"}>{t("Gear finder","Подбор экипировки")}</Link>
      <Link href={prefix+"/wow/forever/dungeons"}>{t("Dungeons","Подземелья")}</Link>
      <Link href={prefix+"/wow/forever/raids"}>{t("Raids","Рейды")}</Link>
      <Link href={prefix+"/wow/forever/library"}>{t("Library","Библиотека")}</Link>
    </nav>}
  </div>;
  if (!guest && !ready && status!=="error") return <Skeleton ru={ru} title={t("My characters","Мои персонажи")}/>;
  if (characterId && ready && !hero) return <div className={styles.wrap}>
    <h1>{t("Character unavailable","Персонаж недоступен")}</h1>
    <a href={rosterPath}>← {sections.characters[ru?1:0]}</a>
  </div>;
  return <div className={styles.wrap} onClick={accountLink}>
    <header className={styles.hero}>
      <div className={styles.identity}>
        {hero && <HeroPortrait hero={hero} ru={ru} size={56}/>}
        <div>
          <h1>{detailPath && !characterId?<a className={styles.heroName} href={detailPath}>{hero?.name}</a>:hero?.name??t("My characters","Мои персонажи")}</h1>
          {hero && <div className={styles.row}><span>{profile}</span>
            <a href={characterId?rosterPath:"#characters"}>{t("Switch character","Сменить персонажа")}</a>
            {characterId && hero.id!==account.forever?.id && <AtlasButton size="sm" disabled={status!=="ready"} onClick={()=>void updateAccount(a=>({...a,forever:hero}))}>{t("Set as main","Выбрать основным")}</AtlasButton>}
          </div>}
        </div>
      </div>
      <Navigation versions label={t("Game version","Версия игры")}>
        {(["retail","forever"] as const).map(v=><Link key={v} href={prefix+accountPath(v)+(tab==="overview"?"":"#"+tab)} aria-current={v===edition?"page":undefined}>
          <Image src={"/assets/wow/versions/"+v+".png"} width={26} height={26} alt=""/>{v==="retail"?visualCopy[lang].retailEdition:"Forever"}
        </Link>)}
      </Navigation>
    </header>
    {ready && <Navigation label={t("Account sections","Разделы аккаунта")}>{Object.entries(sections).map(([key,title])=>
      <a href={(characterId && ["characters","alts","settings"].includes(key)?prefix+accountPath(edition):"")+"#"+key} key={key} aria-current={tab===key?"page":undefined}><SectionIcon section={key}/>{title[ru?1:0]}</a>)}</Navigation>}
    <div key={edition+tab} className={styles.panel}>
      {intro}
      {(status==="error" || error) && <div role="alert">
        <p>{error==="size"?t("Storage full. Remove an export or use a smaller file.","Недостаточно места. Удалите импорт или выберите файл поменьше."):error==="conflict"?t("Another tab saved changes. Reload before trying again.","В другой вкладке есть изменения. Обновите данные."):t("Account sync failed.","Не удалось синхронизировать аккаунт.")}</p>
        <AtlasButton onClick={reloadAccount}>{t("Reload","Обновить")}</AtlasButton>
      </div>}
      {ready && <>
        {tab!=="overview" && <h2>{sections[tab as keyof typeof sections][ru?1:0]}</h2>}
        {hero && edition==="retail" && (tab==="gear" || (tab==="overview" && snapshot===null)) && <p role="status">{snapshot
          ? [snapshot.specialization.specName,snapshot.character.itemLevel && t("Item level ","Уровень предметов ")+snapshot.character.itemLevel,
            snapshot.character.mythicRating && "Mythic+ "+snapshot.character.mythicRating].filter(Boolean).join(" · ")
          : snapshot===null?t("Battle.net profile unavailable.","Профиль Battle.net недоступен."):t("Loading profile…","Загружаем профиль…")}</p>}
        {tab==="alts" && <Alts key={edition} edition={edition} ru={ru} journal={journal}/>}
        {tab==="history" && (hero?<History key={hero.id} hero={hero} edition={edition} ru={ru} journal={journal}/>:<a href="#characters">{t("Choose a character","Выбрать персонажа")}</a>)}
        {tab==="weekly" && (hero?<Weekly hero={hero} ru={ru} edition={edition} journal={journal} raids={raids[edition]}/>
          :<a href="#characters">{t("Choose a character","Выбрать персонажа")}</a>)}
        {tab==="builds" && (!hero?<a href="#characters">{t("Choose a character","Выбрать персонажа")}</a>
          :edition==="retail"?<RetailBuilds key={hero.id} hero={hero} snapshot={snapshot} ru={ru}/>:<ForeverBuilds key={hero.id} hero={hero} ru={ru}/>)}
        {tab==="gear" && (!hero?<a href="#characters">{t("Choose a character","Выбрать персонажа")}</a>
          :gear)}
        {tab==="overview" && hero && <>
          <div className={styles.digest}>
            <section>
              <h2><a href="#weekly">{t("This week","Эта неделя")}</a></h2>
              <Weekly compact hero={hero} ru={ru} edition={edition} journal={journal} raids={raids[edition]}/>
            </section>
            <section>
              <h2><a href="#history">{t("Character progress","Развитие героя")}</a></h2>
              <History compact hero={hero} edition={edition} ru={ru} journal={journal}/>
            </section>
          </div>
          <div className={styles.featured}>{actions.map(([path,title,detail])=>
            <a key={path} href={path?.startsWith("#") ? path : prefix+path} className={styles.entry}><small>{detail}</small><h3>{title}</h3></a>)}</div>
          <h2><a href="#gear">{t("Gear","Экипировка")}</a></h2>
          {gear}
          {links.length>0 && <><h2>{t("Favorites","Избранное")}</h2><div className={styles.row}>{links.slice(-3).map(item=><a key={item.href} href={item.href}>{item.title}</a>)}</div></>}
        </>}
        {tab==="characters" && <Characters journal={journal} key={edition} edition={edition} ru={ru}/>}
        {tab==="favorites" && <>
          {!links.length && <p>{t("Open the account menu on a guide or item page to save it here.","Добавьте гайд или предмет через меню аккаунта на его странице.")}</p>}
          {links.map(item=><div key={item.href} className={styles.row}><a href={item.href}>{item.title}</a>
            <AtlasButton disabled={status==="saving"} onClick={()=>void updateAccount(a=>({...a,favorites:a.favorites.filter(f=>f!==item)}))}>{t("Remove","Удалить")}</AtlasButton></div>)}
        </>}
        {tab==="settings" && <>
          <p>{t("Default edition","Версия по умолчанию")} · {account.edition==="forever"?"Forever":visualCopy[lang].retailEdition}</p>
          <div className={styles.row}>
            {edition!==account.edition && <AtlasButton disabled={status==="saving"} onClick={()=>void updateAccount(a=>({...a,edition}))}>{t("Set as default","Использовать по умолчанию")}</AtlasButton>}
            {hero && <AtlasButton disabled={status==="saving"} onClick={()=>void updateAccount(a=>({...a,[edition]:undefined}))}>{t("Clear main character","Сбросить выбор героя")}</AtlasButton>}
            <a href={(ru?"":"/ru")+accountPath(edition)+"#settings"}>{t("Русский","English")}</a>
            <AtlasButton onClick={()=>void signOut({redirectTo:prefix+"/account"})}>{t("Sign out","Выйти")}</AtlasButton>
          </div>
        </>}
      </>}
    </div>
  </div>;
}
