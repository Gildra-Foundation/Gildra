"use client";
import { visualCopy } from "./visualCopy";
import { usePathname } from "next/navigation";
import { accountPath, editionFor, safePage } from "@/lib/arcana/model";
import { reloadAccount, updateAccount, useArcana } from "@/lib/arcana/store";
import { accountLink } from "./accountLink";
import { SectionIcon } from "./SectionIcon";
import styles from "./menu.module.css";

export function AccountMenu({ id, lang }: {id:string;lang:"en"|"ru"}) {
  const {account,status,error} = useArcana();
  const path = usePathname();
  const edition = editionFor(path, account.edition);
  const hero = account[edition];
  const base = (lang === "ru" ? "/ru" : "") + accountPath(edition);
  const saved = account.favorites.some(f => f.href === path && f.hero === hero?.id);
  return <div onClick={accountLink} id={id} popover="auto" className={styles.menu}>
    {hero?<a href={(edition==="forever"?base+"/characters/":(lang==="ru"?"/ru":"")+"/wow/characters/")+hero.id}><strong>{hero.name} · {hero.realm}</strong></a>:<strong>{edition==="forever"?"Forever":visualCopy[lang].retailEdition}</strong>}
    <a href={base}><SectionIcon section="overview"/>{visualCopy[lang].overview} · {edition==="forever"?"Forever":visualCopy[lang].retailEdition}</a>
    <a href={base+"#characters"}><SectionIcon section="characters"/>{visualCopy[lang].characters}</a>
    <a href={base+"#alts"}><SectionIcon section="alts"/>{visualCopy[lang].alts}</a>
    {hero && <>
      <a href={base+"#weekly"}><SectionIcon section="weekly"/>{visualCopy[lang].weekly}</a>
      <a href={base+"#history"}><SectionIcon section="history"/>{visualCopy[lang].history}</a>
      <a href={base+"#gear"}><SectionIcon section="gear"/>{visualCopy[lang].gear}</a>
      <a href={base+"#builds"}><SectionIcon section="builds"/>{visualCopy[lang].builds}</a>
      {safePage(path) && <button disabled={status!=="ready"} onClick={()=>{
        const title = document.querySelector("h1")?.textContent?.trim() || document.title;
        void updateAccount(a => ({...a, favorites: saved
          ? a.favorites.filter(f=>f.href!==path || f.hero!==hero.id)
          : [...a.favorites,{title:title.slice(0,120),href:path,hero:hero.id}]}));
      }}>{saved ? (visualCopy[lang].removeFavorite) : (visualCopy[lang].addFavorite)}</button>}
    </>}
    <a href={base+"#favorites"}><SectionIcon section="favorites"/>{visualCopy[lang].favorites}</a>
    <a href={base+"#settings"}><SectionIcon section="settings"/>{visualCopy[lang].settings}</a>
    {(error || status==="error") && <button onClick={reloadAccount}>{visualCopy[lang].reload}</button>}
  </div>;
}
