import {useState} from "react";
import {AtlasCheckbox,AtlasInput} from "@gildra/atlas-ui/AtlasField";
import {AtlasTooltip} from "@gildra/atlas-ui/AtlasTooltip";
import {ResilientImage} from "@/components/media/ResilientImage";
import type {ForeverRecord} from "@/lib/forever/database/contract";
import {recordIcon} from "@/lib/forever/database/recordIcon";
import type {Lang} from "@/lib/i18n-paths";
import {comparisonCopy} from "@/lib/wow/gear/comparisonCopy";
import {farmTimes,frequency,isRaidLocation,type FrequencyBook} from "@/lib/wow/gear/dropFrequency";
import {effectNotice,eyeRevision,pairRates,presetLoss,regenScope} from "@/lib/wow/gear/foreverEffects";
import {foreverProgressId} from "@/lib/wow/gear/foreverProgress";
import {activation,activationParameters,isUseItem,type UseId} from "@/lib/wow/gear/foreverUse";
import {formatDps} from "@/lib/wow/gear/formatDps";
import type {useProgress} from "@/lib/wow/gear/useProgress";
import {formatNumber} from "@/lib/format";
import {DropSource} from "./DropSource";
import {dropBossName} from "./dropBossNames";
import {foreverPickerCopy} from "./foreverPickerCopy";
import {foreverUseCopy} from "./foreverUseCopy";
import {instanceName} from "./instanceLocalization";
import {RecordTooltip} from "./library/RecordTooltip";
import {foreverSlotLabel,names,type Job,type NativeCheck,type SetEffect,type Winner,type WornItem} from "./picker/pickerModel";
import styles from "./foreverPicker.module.css";

function SwapItem({name,record,lang,item}:{item?:WornItem;name?:string|null;record?:ForeverRecord|null;lang:Lang}) {
  if (!name) return <span aria-label={comparisonCopy[lang].empty}>—</span>;
  if (!record) return <span>{name}</span>;
  const label=item?.randomSuffix?name:record.name[lang]??name;
  const details=item?.randomSuffix?{...record,name:{en:name}}:record;
  return <AtlasTooltip content={<div className={styles.tip}><RecordTooltip record={details} lang={lang}/>
    {(item?.randomSuffix||item?.enchant)?<small>{foreverPickerCopy[lang].baseStats}</small>:null}</div>} focusable>
    <span className={styles.item} aria-label={label} role="img">
      <ResilientImage width={40} height={40} alt="" src={recordIcon(record)} fallback={<span>{label}</span>}/>
    </span>
  </AtlasTooltip>;
}

function UsePreview({id,ru,equipped}:{id:UseId;ru:boolean;equipped:boolean}) {
  const {initial,max}=activationParameters(id);
  const [raw,setRaw]=useState(String(initial));
  const result=activation(id,raw);
  const copy=foreverUseCopy[ru?"ru":"en"];
  return <details data-use-preview={id} className={styles.times}>
    <summary>{equipped?copy.equipped:copy.next}</summary>
    <label><span>{copy.label[id]}</span><AtlasInput type="number" min={0} step={1} max={max} value={raw}
      aria-invalid={!result} onChange={event=>setRaw(event.target.value)}/></label>
    <output aria-live="polite">{copy.describe(result,max)}</output>
  </details>;
}

/** One answer of the search: its gain, the swaps, where they drop and how sure the number is. */
export function Recommendation({ emptyMessage, engineRevision, effectRevision, row, freeLead, value, lang, finished, records,checks,native,setEffect,observedRates={} }: { emptyMessage?:string;engineRevision?:string;effectRevision?:string; freeLead?:number|null;setEffect?:SetEffect;native?:NativeCheck;observedRates?:FrequencyBook;checks?:ReturnType<typeof useProgress>;records?:Job["records"]; row?:Winner|null; value?:boolean; lang:Lang; finished:boolean }) {
  const ru=lang==="ru";
  const copy=foreverPickerCopy[lang];
  const fmt=(n:number,d=2)=>formatNumber(n,lang,d);
  const gold=(n:number)=>fmt(n/10000,4)+copy.gold;
  const signed=(n:number)=>(n>0?"+":"")+formatDps(n,lang);
  const [minutes,setMinutes]=useState<Record<string,string>>({});
  const {attempts,estimates}=farmTimes(observedRates,finished&&row?row.changes:[],minutes,checks?.done??[]);
  const slotLabel=(slot:string)=>foreverSlotLabel(slot,ru);
  const content = !row ? <p>{finished ? emptyMessage ?? copy.noGain :
      copy.waiting}</p> : <>
      <strong>{value ? formatDps(row.gainPerGold ?? 0,lang,4)+copy.dpsPerGold : fmt(row.dps)+" DPS"}</strong>
      <p>{row.gain>=0?"+":""}{formatDps(row.gain,lang)} DPS {row.gainStandardError>0 && <span title={copy.gainError}>± {formatDps(row.gainStandardError,lang)}</span>} · {gold(row.copper)}</p>
      {row.missingSummons?.map(pet=><p className={styles.note} key={pet} data-missing-summon={pet}>
        {copy.missingSummons[pet]}
      </p>)}
      {row.changes.length ? <ul>{row.changes.map(c=>{
        const progressId=foreverProgressId(c.item);
        const notice=effectNotice(engineRevision,c,effectRevision,copy);
        const regen=regenScope(engineRevision,c);
        return <li key={c.slot}>{slotLabel(c.slot)} · <span className={styles.swap}>
          <SwapItem item={c.oldItem} name={c.oldName} record={c.oldItem?.id?records?.[c.oldItem.id]:null} lang={lang}/> →
          <SwapItem item={c.item} name={c.name} record={c.item?.id?records?.[c.item.id]:null} lang={lang}/>
        </span>{c.enchantName && <strong className={styles.enchant}> · {c.enchantName}</strong>}
        {notice&&<div data-item-effects={notice.scope} className={styles.note}>{notice.text}</div>}
        {finished&&notice&&(effectRevision===eyeRevision||effectRevision===pairRates)&&
          [c.oldItem?.id,c.item?.id].map((id,index)=>isUseItem(id)&&
            <UsePreview key={index+"-"+id} id={id} equipped={index===0} ru={ru}/>)}
        {regen&&<div data-item-regen={regen} className={styles.note}>{copy.regen}</div>}
        {c.item?.randomSuffix&&c.acquisition==="loot"&&<div data-conditional-roll={c.item.randomSuffix}>
          {copy.randomChance}
        </div>}
        {c.sources?.map(route=>{
          const sample=frequency(observedRates,route,c.item);
          return <div key={route.location+(route.npcId??route.encounterId??route.boss)}><DropSource href={route.evidence}>
            {instanceName(route.zone,lang)} · {dropBossName(route,lang)}</DropSource>
            {!sample&&isRaidLocation(route.location)&&!c.item?.randomSuffix&&<small> · {copy.unknownRate}</small>}
            {sample&&<> · {sample.rare&&<span data-rare-kill>{copy.rareKill} </span>}<DropSource data-drop-rate href={sample.href}
              aria-label={!("kills" in sample) ? (sample.provider==="Wowhead"?"":sample.provider+" · ")+fmt(sample.percent)+"%" :
                copy.observed+" "+fmt(sample.percent)+"% · "+fmt(sample.kills)+" "+copy.kills}>
              {"provider" in sample&&sample.provider!=="Wowhead"&&sample.provider+" · "}
              {fmt(sample.percent)}%{"seen" in sample&&"provider" in sample&&" ("+sample.seen+"/"+sample.kills+")"}</DropSource></>}
          </div>;
        })}
        {finished && checks && progressId && c.acquisition!=="owned" && <AtlasCheckbox id={"fa-done-"+(value?"value":"dps")+c.slot}
          label={comparisonCopy[ru?"ru":"en"].obtained} disabled={checks.busy} checked={checks.done.includes(progressId)}
          onCheckedChange={()=>checks.toggle(progressId)}/>}
        {c.acquisition==="owned" && <small> · {comparisonCopy[ru?"ru":"en"].owned}</small>}
      </li>;})}</ul> :
        <p>{copy.equipped}</p>}
      {attempts.size>0&&<details data-drop-times className={styles.times}>
        <summary>{copy.farmTime}</summary>
        <p>{copy.farmBasis}</p>
        {[...attempts].map(([key,route])=><label key={key}>
          <span>{dropBossName(route,lang)} · {route.rare?copy.rareMinutes:copy.attemptMinutes}</span>
          <AtlasInput type="number" min={1} max={1440} step={1} value={minutes[key]??""}
            onChange={event=>{const value=event.target.value;setMinutes(prev=>({...prev,[key]:value}));}}/>
        </label>)}
        <ol aria-live="polite">{estimates.map(({key,source,slot,sample,mean})=>
          <li key={key+"-"+slot}>{slotLabel(slot)} · {dropBossName(source,lang)}
            {mean!==null&&<> · <b>{copy.average} {fmt(mean,1)} {copy.min}</b></>}
            <div><DropSource href={sample.href}>
              {(!("provider" in sample)||sample.provider!=="Wowhead") && (("provider" in sample ? sample.provider : "seen" in sample ? "Azeroth.wiki" : "NeverFF")+" · ")}{fmt(sample.percent)}%{!("kills" in sample) ? null : "seen" in sample
              ? <> · <span data-drop-counts>{copy.drops} {fmt(sample.seen)} / {fmt(sample.kills)}</span></>
              : <> · {fmt(sample.kills)} {copy.kills}</>}</DropSource></div>
            {"seen" in sample&&<div data-drop-interval>{copy.interval} · {fmt(sample.lower,3)}–{fmt(sample.upper,3)}%</div>}
          </li>)}</ol>
      </details>}
      {finished&&row.changes.length>0&&setEffect&&(setEffect.unavailable
        ? <p data-set-unavailable>{copy.setUnavailable}</p>
        : <details data-set-effect={value?"value":"dps"}>
          <summary>{copy.setContribution} · {Math.abs(setEffect.gain)<=1.96*setEffect.standardError
            ? copy.setUncertain : signed(setEffect.gain)+" DPS"}</summary>
          {setEffect.gained.map(b=><p key={b.id+"-"+b.count}>{copy.setGained} · {b.name} ×{b.count}</p>)}
          {setEffect.lost.map(b=><p key={b.id+"-"+b.count}>{copy.setLost} · {b.name} ×{b.count}</p>)}
          <p>{copy.setWithout} · {signed(setEffect.withoutGain)} DPS</p>
          <p>{copy.setIncluded} · {signed(setEffect.gain)} ± {formatDps(setEffect.standardError,lang)} DPS</p>
          <p>WoWSims · {fmt(setEffect.iterations)} {copy.presetFights}</p>
        </details>)}
      {finished&&native&&<details data-native-check={value?"value":"dps"}>
        <summary>{!native.unsupported&&presetLoss(row,native)?copy.presetLoss:copy.presetCheck}</summary>
        {native.unsupported?<p>{native.unavailable
          ? (copy.presetUnavailable)
          : (copy.presetUnsupported)}</p>:<>
          <p data-native-profile>{names[native.preset]?.[ru?1:0]??"ForeverSims"} · {fmt(native.duration)} {copy.secondsShort} · {fmt(native.iterations)} {copy.presetFights}</p>
          {native.targetType && typeof native.bonusActive==="boolean" && <p data-creature-bonus>
            {copy.targets[native.targetType]} · {native.bonusActive ? copy.bonusOn : copy.bonusOff}
          </p>}
          <p>{fmt(native.baseline)} → {fmt(native.dps)} DPS · Δ {formatDps(native.gain,lang)} ± {formatDps(native.standardError,lang)}</p>
          <p>{native.noIncomingMelee ? copy.presetNoHits : copy.presetCaveat}</p>
        </>}
      </details>}
      {!!row.purchases.length && <details><summary>{copy.buyouts}</summary><ul>{row.purchases.map(p=>
        <li key={p.id}>{p.name} ×{p.quantity} · {gold(p.copper)}</li>)}</ul></details>}
    </>;
  return <article className={styles.result}>
    {freeLead!=null && row ? <>
      <h3>{copy.paidComparison}</h3>
      <details data-paid-alternative>
        <summary>{gold(row.copper)} · {fmt(freeLead)==="0" ? copy.matchesFree :
          (ru?"на ":"")+fmt(freeLead)+" "+copy.belowFree}</summary>
        {content}
      </details>
    </> : <><h3>{value ? copy.bestValue : copy.bestDps}</h3>{content}</>}
  </article>;
}
