"use client";
import { useEffect, useState } from "react";
import { characterSlug } from "@/lib/wow/characterSlug";
import type { BattleNetCharacter } from "@/lib/wow/battleNetCharacters";
import type { Edition, Hero } from "@/lib/arcana/model";
import { useArcana } from "@/lib/arcana/store";
import { classTrees, foreverClasses } from "@/lib/data/wow/foreverRoster";
import { inventoryCopy } from "./inventoryCopy";

export type RosterHero = Hero & {race?:string; faction?:string; armory?:string; spec?:string; ilvl?:number};
type Player={race?:number|string; talentsString?:string};
function importDetails(hero:Hero,ru:boolean):RosterHero {
  const p=hero.profile as {raid?:{parties?:{players?:Player[]}[]};player?:Player};
  const player=p?.raid?.parties?.[0]?.players?.[0]??p?.player;
  const races=["Dwarf","Gnome","Human","NightElf","Orc","Tauren","Troll","Undead"];
  const index=typeof player?.race==="number"?player.race-1:races.indexOf(String(player?.race).replace(/^Race/,""));
  const lang=ru?"ru":"en";
  const race=inventoryCopy[lang].races[index];
  const faction=!race?undefined:inventoryCopy[lang][index<4?"alliance":"horde"];
  const cls=foreverClasses.find(c=>c.slug===hero.className);
  const points=typeof player?.talentsString==="string" && /^\d*(-\d*){0,2}$/.test(player.talentsString)
    ?player.talentsString.split("-").map(tree=>[...tree].reduce((n,v)=>n+Number(v),0)):[];
  const top=Math.max(...points);
  const spec=cls && top>0 && points.indexOf(top)===points.lastIndexOf(top)?classTrees[cls.slug][points.indexOf(top)]?.name[lang]:undefined;
  return {...hero,race,faction,spec};
}

// Keep transient roster metadata out of the synced character selection.
export function selection({id,name,realm,className,level,classId,profile}:Hero):Hero {
  return {id,name,realm,className,level,classId,profile};
}

type Region = { characters: BattleNetCharacter[]; status: number };

export function useRoster(edition:Edition,ru:boolean) {
  const {account} = useArcana();
  const [roster,setRoster] = useState<RosterHero[]>();
  const [warning,setWarning] = useState(false);
  const [attempt,retry] = useState(0);
  const forever = edition==="forever";
  useEffect(()=>{
    if (forever) return;
    const controller = new AbortController();
    fetch("/api/wow/characters/roster?regions=eu,us,kr,tw&locale="+(ru?"ru":"en")+(attempt?"&refresh=1":""),{cache:"no-store",signal:controller.signal})
      .then(async r=>{
        if (!r.ok) throw Error();
        const {regions}:{regions:Region[]} = await r.json();
        if (controller.signal.aborted) return;
        const heroes = regions.flatMap(r=>r.characters).map(c=>({
          id:characterSlug(c), name:c.name, realm:c.realm.name+" · "+c.region.toUpperCase(),
          className:c.playableClass.name, level:c.level, classId:c.playableClass.id,
          race:c.playableRace?.name,faction:c.faction?.name,armory:c.armoryUrl,spec:c.specialization,ilvl:c.itemLevel
        }));
        setRoster(Array.from(new Map(heroes.map(h=>[h.id,h])).values()).sort((a,b)=>b.level-a.level));
        setWarning(regions.some(r=>r.status!==200 && r.status!==404));
      }).catch(()=>{ if (!controller.signal.aborted) {setWarning(true);setRoster([]);} });
    return ()=>controller.abort();
  },[forever,ru,attempt]);
  return {heroes:forever?account.imports.map(h=>importDetails(h,ru)):roster,warning,retry:()=>{setWarning(false);setRoster(undefined);retry(n=>n+1);}};
}
