"use client";
import { visualCopy } from "./visualCopy";
import { useMemo, useState } from "react";
import type { CharacterAuditSnapshot } from "@/lib/wow/characterAudit";
import { importedPlayer, type Hero } from "@/lib/arcana/model";
import { useRequest } from "@/lib/client/useRequest";
import { retailSlots, foreverWireSlots } from "@/lib/wow/gear/slots";
import { EquipmentItem } from "./EquipmentItem";
import { foreverIconUrl, type ForeverRecord, foreverRecordPath } from "@/lib/forever/database/contract";
import { Skeleton } from "./Skeleton";
import { Inventory, importedModel } from "./Inventory";

type SnapshotAnswer = {snapshot?:CharacterAuditSnapshot|null};
/** The hero as Battle.net has them; undefined while loading, null when it did not answer. */
export function useSnapshot(hero:Hero|undefined, ru:boolean) {
  const {data,error} = useRequest<SnapshotAnswer>(hero ? "/api/wow/characters/"+hero.id : null,
    {body:{inventory:true,locale:ru?"ru":"en"},timeoutMs:60_000});
  // A profile without talents is refused (422) but still carries the gear.
  const answer = data ?? error?.body as SnapshotAnswer|undefined;
  return answer?.snapshot ?? (data || error ? null : undefined);
}

const viewerSlots:Record<string,number> = {
  HEAD:1,SHOULDER:3,SHIRT:4,CHEST:5,WAIST:6,LEGS:7,FEET:8,WRIST:9,HANDS:10,BACK:16,TABARD:19,MAIN_HAND:21,OFF_HAND:22
};

export function RetailGear({snapshot,ru,id}:{snapshot?:CharacterAuditSnapshot|null;ru:boolean;id:string}) {
  const href = (ru?"/ru":"")+"/wow/characters/"+id;
  const model=useMemo(()=>{
    if (!snapshot?.appearance) return;
    const modelItems:[number,number][]=[];
    let partial=false;
    for (const item of snapshot.gear) {
      const slot=item.robe?20:viewerSlots[item.slotType??""];
      if (!slot) continue;
      const display=item.displayId??snapshot.appearance.modelItems?.find(([key])=>key===slot)?.[1];
      if (display) modelItems.push([slot,display]);
      else if (item.itemId) partial=true;
    }
    return {appearance:{...snapshot.appearance,presetId:"inventory-"+id,modelItems},partial};
  },[snapshot,id]);
  if (snapshot===undefined) return <Skeleton ru={ru} variant="gear"/>;
  const equipment=snapshot?.gear??[];
  const itemView=(item:CharacterAuditSnapshot["gear"][number])=>
    <EquipmentItem key={item.slotType??item.slot} ru={ru} slot={item.slot} name={item.name} icon={item.iconUrl}
      level={item.itemLevel} details={item.details} href={item.href}/>;
  return <>
    <a href={href+"#upgrades"}>{visualCopy[ru?"ru":"en"].audit} →</a>
    {snapshot && <Inventory key={id} id={id} name={snapshot.character.name} render={snapshot.media?.render} ru={ru} appearance={model?.appearance} partial={model?.partial}
      slots={retailSlots.map((slot,i)=>{
        const item=equipment.find(g=>g.slotType===slot);
        return item?itemView(item):<EquipmentItem key={slot} slot={ru?slotRu[i]:foreverWireSlots[i]} name="" ru={ru}/>;
      })}
      extra={equipment.filter(g=>!retailSlots.some(slot=>g.slotType===slot)).map(itemView)}/>}
  </>;
}

export const slotRu = ["Голова","Шея","Плечи","Спина","Грудь","Запястья","Кисти рук","Пояс","Ноги","Ступни","Кольцо 1","Кольцо 2","Аксессуар 1","Аксессуар 2","Правая рука","Левая рука","Дальний бой"];
type Equipped = {displayId?:number;robe?:boolean} & ForeverRecord["name"] & Pick<ForeverRecord,"level"|"quality"|"localIcon"|"icon"|"attributes"|"requiredLevel">;
type Player = { race?:string|number; gender?:string|number; equipment?: {items?: {id?:number}[]} };
const noNames:Record<string,Equipped|null> = {};
export function ForeverGear({hero,ru}:{hero:Hero;ru:boolean}) {
  const player = useMemo(()=>importedPlayer<Player>(hero),[hero]);
  const items = player?.equipment?.items;
  const equipped = useMemo(()=>foreverWireSlots.map((_,i)=>Number(items?.[i]?.id)),[items]);
  const ids = equipped.filter(id=>id>0 && Number.isSafeInteger(id));
  const query = ids.join(",");
  const {data,error} = useRequest<Record<string,Equipped|null>>(query ? "/api/wow/forever/equipped?items="+query : null);
  const names = data ?? (error ? noNames : undefined);
  const modelId=importedModel(player?.race,player?.gender);
  const [ranged,setRanged]=useState(false);
  const bow=names?.[equipped[16]]?.displayId;
  const model=useMemo(()=>{
    if (!names && equipped.some(id=>id>0)) return;
    const modelItems:[number,number][]=[];
    let partial=false;
    const showRanged=bow && (ranged || !equipped[14]);
    for (const [i,key] of retailSlots.entries()) {
      if (showRanged && i>=14) continue;
      const id=equipped[i];
      if (!id || !viewerSlots[key]) continue;
      const display=names?.[id]?.displayId;
      if (display) modelItems.push([names?.[id]?.robe?20:viewerSlots[key],display]);
      else partial=true;
    }
    if (showRanged) modelItems.push([21,bow]);
    return {appearance:{modelId,presetId:"inventory-"+hero.id,modelItems},partial};
  },[names,equipped,modelId,hero.id,bow,ranged]);
  return <>
    <Inventory key={hero.id} id={hero.id} name={hero.name} ru={ru} classic pending={!model} ranged={bow && equipped[14]?{active:ranged,toggle:()=>setRanged(!ranged)}:undefined} appearance={model?.appearance ?? {modelId,presetId:"pending",modelItems:[]}} partial={model?.partial} slots={foreverWireSlots.map((slot,i)=>{
      const id = Number(items?.[i]?.id);
      const record = names?.[id];
      return <EquipmentItem key={slot} slot={ru?slotRu[i]:slot} ru={ru}
        name={ids.includes(id) ? record?.[ru?"ru":"en"] || record?.en || (visualCopy[ru?"ru":"en"].item)+id : ""}
        href={ids.includes(id)?foreverRecordPath("item",id,ru?"ru":"en"):undefined}
        icon={record?.localIcon ?? foreverIconUrl(record?.icon)}
        level={record?.level} required={record?.requiredLevel} quality={record?.quality} attributes={record?.attributes}/>;
    })}/>
  </>;
}
