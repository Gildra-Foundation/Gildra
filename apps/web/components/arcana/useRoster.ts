"use client";
import { useMemo, useState } from "react";
import { characterSlug } from "@/lib/wow/characterSlug";
import type { BattleNetCharacter } from "@/lib/wow/battleNetCharacters";
import { importedPlayer, importedRace, type Edition, type Hero } from "@/lib/arcana/model";
import { useArcana } from "@/lib/arcana/store";
import { useRequest } from "@/lib/client/useRequest";
import { classTrees, foreverClasses } from "@/lib/data/wow/foreverRoster";
import { inventoryCopy } from "./inventoryCopy";

export type RosterHero = Hero & {race?:string; faction?:string; armory?:string; spec?:string; ilvl?:number};
type Player={race?:number|string; talentsString?:string};
function importDetails(hero:Hero,ru:boolean):RosterHero {
  const player=importedPlayer<Player>(hero);
  const index=importedRace(player?.race);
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
function readRoster(regions:Region[]):RosterHero[] {
  const heroes = regions.flatMap(r=>r.characters).map(c=>({
    id:characterSlug(c), name:c.name, realm:c.realm.name+" · "+c.region.toUpperCase(),
    className:c.playableClass.name, level:c.level, classId:c.playableClass.id,
    race:c.playableRace?.name,faction:c.faction?.name,armory:c.armoryUrl,spec:c.specialization,ilvl:c.itemLevel
  }));
  return Array.from(new Map(heroes.map(h=>[h.id,h])).values()).sort((a,b)=>b.level-a.level);
}

export function useRoster(edition:Edition,ru:boolean) {
  const {account} = useArcana();
  const forever = edition==="forever";
  // Asked again, the roster is read from Battle.net, not from the server's cache.
  const [fresh,setFresh] = useState(false);
  const {data,error,reload} = useRequest<{regions:Region[]}>(forever ? null :
    "/api/wow/characters/roster?regions=eu,us,kr,tw&locale="+(ru?"ru":"en")+(fresh?"&refresh=1":""),{cache:"no-store",timeoutMs:60_000});
  const heroes = useMemo(()=>forever ? account.imports.map(h=>importDetails(h,ru)) : data ? readRoster(data.regions) : error && [],
    [forever,account.imports,ru,data,error]);
  const warning = Boolean(error || data?.regions.some(r=>r.status!==200 && r.status!==404));
  return {heroes,warning,retry:()=>{setFresh(true);reload();}};
}
