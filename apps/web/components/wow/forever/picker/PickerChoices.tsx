import {memo,useState,type Dispatch,type SetStateAction} from "react";
import {AtlasButton} from "@gildra/atlas-ui/AtlasButton";
import {AtlasCheckbox} from "@gildra/atlas-ui/AtlasField";
import type {Lang} from "@/lib/i18n-paths";
import {foreverPickerCopy} from "../foreverPickerCopy";
import {instanceName} from "../instanceLocalization";
import {foreverSlotLabel,slotIcons,slots,type Options} from "./pickerModel";
import styles from "../foreverPicker.module.css";

// A running search redraws the page several times a second: both lists are memoized, their boxes are many.

/** The dungeons and raids whose drops the search may use. */
export const LocationChoice=memo(function LocationChoice({shown,lang,dungeon,options,locations,setLocations,hasRolls,randomProperties,setRandomProperties}:{
  /** Off for a search at the auction only; what was opened here stays open for the way back. */
  shown:boolean; lang:Lang; dungeon:string|null; options:Options|null; locations:string[]; setLocations:Dispatch<SetStateAction<string[]>>;
  hasRolls:boolean; randomProperties:boolean; setRandomProperties:(on:boolean)=>void;
}) {
  const t=(en:string,ruText:string)=>lang==="ru"?ruText:en;
  const [editLocations,setEditLocations]=useState(!dungeon);
  if(!shown)return null;
  const available=options?.locations?.filter(x=>x.count>0)??[];
  const groups=[true,false].map(raid=>({raid,places:available.filter(x=>(x.kind==="raid")===raid)}));
  return <fieldset className={styles.pick}>
      <legend>{t("Locations","Локации")} · {locations.length}</legend>
      {locations.length > 0 && locations.length <= 3 && <div className={styles.selectedPlaces}>
        {available.filter(place => locations.includes(place.id)).map(place =>
          <AtlasButton key={place.id} type="button" variant="ghost"
            aria-label={t("Remove", "Убрать") + " " + instanceName(place.name,lang)}
            onClick={() => { setEditLocations(true); setLocations(old => old.filter(id => id !== place.id)); }}>
            {instanceName(place.name,lang)} ×
          </AtlasButton>)}
      </div>}
      {dungeon && locations.length > 0 && <AtlasButton type="button" variant="ghost"
        aria-expanded={editLocations} onClick={() => setEditLocations(!editLocations)}>
        {editLocations ? t("Hide locations", "Скрыть локации") : t("Change locations", "Изменить локации")}
      </AtlasButton>}
      {(!dungeon || editLocations || !locations.length) && <>
      <AtlasButton type="button" variant="ghost" onClick={()=>{setEditLocations(true);setLocations(locations.length===available.length?[]:available.map(x=>x.id))}}>
        {locations.length===available.length?t("Clear locations","Снять все локации"):t("Select all locations","Выбрать все локации")}
      </AtlasButton>
      {groups.map(({raid,places})=>{
        if(!places.length)return null;
        const ids=places.map(x=>x.id);
        const all=ids.every(id=>locations.includes(id));
        return <div key={String(raid)} className={styles.places} data-kind={raid?"raid":"dungeon"}>
          <AtlasButton type="button" variant="ghost" aria-pressed={all} onClick={()=>setLocations(old=>
            all?old.filter(id=>!ids.includes(id)):[...new Set([...old,...ids])])}>
            {raid?t("Raids","Рейды"):t("Dungeons","Подземелья")} · {ids.filter(id=>locations.includes(id)).length}/{ids.length}
          </AtlasButton>
          {places.map(x=><AtlasCheckbox key={x.id} id={"fa-location-"+x.id}
            label={instanceName(x.name,lang)} checked={locations.includes(x.id)}
            onCheckedChange={on=>setLocations(old=>on?[...old,x.id]:old.filter(id=>id!==x.id))}/>)}
        </div>;
      })}
      </>}
      {hasRolls&&<AtlasCheckbox id="fa-random-properties" checked={randomProperties}
        label={foreverPickerCopy[lang].randomOption}
        onCheckedChange={setRandomProperties}/>}
      {options?.locations?.some(x=>!x.count) && <p className={styles.note}>
        {t("Awaiting verified drops","Ждём подтверждения добычи")} · {options.locations.filter(x=>!x.count).map(x=>instanceName(x.name,lang)).join(", ")}
      </p>}
    </fieldset>;
});

/** The equipment slots to fill. */
export const SlotChoice=memo(function SlotChoice({lang,selected,onChange}:{lang:Lang;selected:number[];onChange:(next:SetStateAction<number[]>)=>void}) {
  const ru=lang==="ru";
  const t=(en:string,ruText:string)=>ru?ruText:en;
  return <fieldset className={styles.pick} id="fa-slots">
    <legend>{t("Slots","Слоты")} · {selected.length}/{slots.length}</legend>
    <div className={styles.tiles}>
      {slots.map((name,i)=><AtlasCheckbox key={name} className={styles.tile} id={"fa-slot-"+i}
        label={<><img alt="" width={32} height={32} src={"/images/wow/forever/icons/raid/inv_"+slotIcons[i]}/>
          {foreverSlotLabel(name,ru)}</>}
        checked={selected.includes(i)} onCheckedChange={on=>onChange(old=>on?[...old,i]:old.filter(x=>x!==i))}/>)}
      <AtlasButton type="button" variant="ghost" onClick={()=>onChange(selected.length===slots.length?[]:slots.map((_,i)=>i))}>
        {selected.length===slots.length?t("Clear all slots","Снять все слоты"):t("Select all slots","Выбрать все слоты")}
      </AtlasButton>
    </div>
  </fieldset>;
});
