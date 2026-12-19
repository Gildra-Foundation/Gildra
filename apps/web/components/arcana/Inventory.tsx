"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { CharacterAppearanceProfile } from "@/lib/wow/characterAudit";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import { chrModelIdForRace } from "@/lib/wow/chrModels";
import { inventoryCopy } from "./inventoryCopy";
import s from "./equipment.module.css";

const Model = dynamic(()=>import("@/components/wow/audit/CharacterModelViewer").then(m=>m.CharacterModelViewer),{ssr:false});
type Appearance = Pick<CharacterAppearanceProfile,"modelId"|"modelItems"|"customizations"|"presetId">;
type Props = {ru:boolean; name:string; id:string; classic?:boolean; appearance?:Appearance; slots:ReactNode[]; extra?:ReactNode[]; ranged?:{active:boolean;toggle:()=>void}; partial?:boolean};

// WoWSims Race enum order differs from Blizzard's ChrRaces table.
const races = ["Dwarf","Gnome","Human","NightElf","Orc","Tauren","Troll","Undead"];
const raceIds = [3,7,1,4,2,6,8,5];
export function importedModel(race:unknown,gender:unknown) {
  const index = typeof race==="number" ? race-1 : races.indexOf(String(race).replace(/^Race/,""));
  const female = gender==="Female" || gender==="FEMALE" || gender==="GenderFemale" || gender===1;
  return chrModelIdForRace(raceIds[index]??1,female)??1;
}

export function Inventory({ru,name,id,classic,appearance,slots,extra,ranged,partial}:Props) {
  const copy=inventoryCopy[ru?"ru":"en"];
  const stage=useRef<HTMLDivElement>(null);
  const [visible,show]=useState(false);
  const [preview,choose]=useState<number>();
  const modelId=preview??appearance?.modelId;
  useEffect(()=>{
    const node=stage.current;
    if (!node) return;
    const observer=new IntersectionObserver(entries=>{
      if (entries.some(e=>e.isIntersecting)) { show(true); observer.disconnect(); }
    },{rootMargin:"180px"});
    observer.observe(node);
    return ()=>observer.disconnect();
  },[]);
  return <div className={s.inventory}>
    <div className={s.column}>{slots.slice(0,6)}{extra}</div>
    <div className={s.stage} ref={stage}>
      {visible && appearance && modelId && <Model key={id+":"+modelId+":"+appearance.modelItems.join(";")} classic={classic} lang={ru?"ru":"en"}
        appearance={{...appearance,modelId}} characterName={name} characterSlug={id}/>}
      <div className={s.caption}>
        <strong>{name}</strong>
        {partial && <small>{copy.partial}</small>}
      </div>
    </div>
    <div className={s.column}>{slots.slice(6,14)}</div>
    <div className={s.weapons}>{slots.slice(14)}</div>
    {classic && <div className={s.preview}>
      <label htmlFor="arcana-body">{copy.body}</label>
      <AtlasSelect id="arcana-body" value={modelId??1} onChange={event=>choose(Number(event.target.value))}>
        {raceIds.flatMap((race,i)=>[false,true].map(female=>{
          const value=chrModelIdForRace(race,female);
          return <option key={value} value={value}>{copy.races[i]} · {female?copy.female:copy.male}</option>;
        }))}
      </AtlasSelect>
      {ranged && <AtlasButton size="sm" aria-pressed={ranged.active} onClick={ranged.toggle}>{copy.ranged}</AtlasButton>}
      <small>{copy.hint}</small>
    </div>}
  </div>;
}
