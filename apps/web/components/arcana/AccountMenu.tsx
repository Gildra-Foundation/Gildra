"use client";
import { usePathname } from "next/navigation";
import { accountPath, editionFor, safePage } from "@/lib/arcana/model";
import { reloadAccount, updateAccount, useArcana } from "@/lib/arcana/store";
import { accountLink } from "./accountLink";
import styles from "./menu.module.css";

export function AccountMenu({ id, lang }: {id:string;lang:"en"|"ru"}) {
  const {account,status,error} = useArcana();
  const path = usePathname();
  const edition = editionFor(path, account.edition);
  const hero = account[edition];
  const base = (lang === "ru" ? "/ru" : "") + accountPath(edition);
  const ru = lang === "ru";
  const saved = account.favorites.some(f => f.href === path && f.hero === hero?.id);
  return <div onClick={accountLink} id={id} popover="auto" className={styles.menu}>
    <strong>{hero ? hero.name + " · " + hero.realm : edition === "forever" ? "Forever" : "Retail"}</strong>
    <a href={base}>My Arcana · {edition==="forever"?"Forever":"Retail"}</a>
    <a href={base+"#characters"}>{ru?"Сменить персонажа":"Switch character"}</a>
    {hero && <>
      <a href={base+"#gear"}>{ru?"Экипировка":"Gear"}</a>
      <a href={base+"#builds"}>{ru?"Билды":"Builds"}</a>
      {safePage(path) && <button disabled={status!=="ready"} onClick={()=>{
        const title = document.querySelector("h1")?.textContent?.trim() || document.title;
        void updateAccount(a => ({...a, favorites: saved
          ? a.favorites.filter(f=>f.href!==path || f.hero!==hero.id)
          : [...a.favorites,{title:title.slice(0,120),href:path,hero:hero.id}]}));
      }}>{saved ? (ru?"Убрать из избранного":"Remove from favorites") : (ru?"В избранное":"Add to favorites")}</button>}
    </>}
    <a href={base+"#favorites"}>{ru?"Избранное":"Favorites"}</a>
    <a href={base+"#settings"}>{ru?"Настройки":"Settings"}</a>
    {(error || status==="error") && <button onClick={reloadAccount}>{ru?"Ошибка синхронизации · Обновить":"Sync failed · Reload"}</button>}
  </div>;
}
