"use client";
import { useEffect, useState, type FormEvent } from "react";
import { AtlasField, AtlasInput } from "@gildra/atlas-ui/AtlasField";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { foreverClasses } from "@/lib/data/wow/foreverRoster";
import { characterSlug } from "@/lib/wow/characterSlug";
import type { BattleNetCharacter } from "@/lib/wow/battleNetCharacters";
import { importHero, type Edition, type Hero } from "@/lib/arcana/model";
import { useArcana, updateAccount } from "@/lib/arcana/store";
import { HeroPortrait } from "./HeroPortrait";
import styles from "./dashboard.module.css";

type Region = { characters: BattleNetCharacter[]; status: number };

export function useRoster(edition:Edition,ru:boolean) {
  const {account} = useArcana();
  const [roster,setRoster] = useState<Hero[]>();
  const [warning,setWarning] = useState(false);
  const [attempt,retry] = useState(0);
  const forever = edition==="forever";
  useEffect(()=>{
    if (forever) return;
    const controller = new AbortController();
    setWarning(false);
    setRoster(undefined);
    fetch("/api/wow/characters/roster?regions=eu,us,kr,tw&locale="+(ru?"ru":"en"),{cache:"no-store",signal:controller.signal})
      .then(async r=>{
        if (!r.ok) throw Error();
        const {regions}:{regions:Region[]} = await r.json();
        if (controller.signal.aborted) return;
        const heroes = regions.flatMap(r=>r.characters).map(c=>({
          id:characterSlug(c), name:c.name, realm:c.realm.name+" · "+c.region.toUpperCase(),
          className:c.playableClass.name, level:c.level, classId:c.playableClass.id
        }));
        setRoster(Array.from(new Map(heroes.map(h=>[h.id,h])).values()).sort((a,b)=>b.level-a.level));
        setWarning(regions.some(r=>r.status!==200 && r.status!==404));
      }).catch(()=>{ if (!controller.signal.aborted) {setWarning(true);setRoster([]);} });
    return ()=>controller.abort();
  },[forever,ru,attempt]);
  return {heroes:forever?account.imports:roster,warning,retry:()=>retry(n=>n+1)};
}

export function Characters({edition,ru}:{edition:Edition;ru:boolean}) {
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

  return <>
    {!heroes && <p role="status">{t("Loading Battle.net characters…","Загружаем героев Battle.net…")}</p>}
    {warning && <AtlasButton onClick={()=>retry()}>{t("Some regions are unavailable. Retry","Часть регионов недоступна. Повторить")}</AtlasButton>}
    {!forever && !warning && !heroes?.length && heroes && <p>{t("No characters found.","Персонажей нет.")}</p>}
    <div className={styles.grid}>{heroes?.map(h=>{
      const active = account[edition]?.id===h.id;
      return <div key={h.id} className={styles.entry} data-active={active||undefined}>
        <div className={styles.row}><HeroPortrait hero={h} ru={ru}/><h3>{h.name}</h3></div><small>{h.realm}</small><span>{foreverClasses.find(c=>c.slug===h.className)?.name[ru?"ru":"en"]??h.className} {h.level}</span>
        <AtlasButton disabled={status!=="ready"||active} onClick={()=>void updateAccount(a=>({...a,[edition]:h}))}>
          {active?t("Main character","Основной персонаж"):t("Set as main","Выбрать основным")}
        </AtlasButton>
        {forever && <AtlasButton variant="ghost" disabled={status!=="ready"} onClick={()=>{
          if (confirm(t("Remove this import, its builds and favorites?","Удалить импорт, билды и избранное героя?")))
            void updateAccount(a=>({...a,imports:a.imports.filter(i=>i.id!==h.id),forever:active?undefined:a.forever,
              builds:a.builds.filter(i=>i.hero!==h.id),favorites:a.favorites.filter(i=>i.hero!==h.id)}));
        }}>{t("Remove","Удалить")}</AtlasButton>}
      </div>;
    })}</div>
    {forever ? <form onSubmit={upload}>
      <h3>{t("Import from WoWSims","Импорт из WoWSims")}</h3>
      <AtlasField label={t("Realm","Сервер")} htmlFor="realm"><AtlasInput id="realm" name="realm" required maxLength={64}/></AtlasField>
      <AtlasField label="WoWSims JSON" htmlFor="profile" hint={t("The whole export is stored in your private account. Use a named player with equipment, rotation and encounter settings. Up to 250 KiB.","Весь файл сохранится в вашем аккаунте. Нужен герой с именем, экипировкой, ротацией и настройками боя. До 250 КиБ.")}>
        <input id="profile" type="file" name="profile" accept=".json,application/json" required/>
      </AtlasField>
      {invalid && <span role="alert">{t("Check the player name, class, gear and file size.","Проверьте имя, класс, экипировку и размер файла.")}</span>}
      <AtlasButton type="submit" variant="primary" disabled={status!=="ready"}>{t("Import and set as main","Импортировать и выбрать")}</AtlasButton>
    </form> : <a href={(ru?"/ru":"")+"/wow/characters"}>{t("Open full roster","Все персонажи")}</a>}
  </>;
}
