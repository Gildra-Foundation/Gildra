import {useEffect,useState} from "react";
import {AtlasButton} from "@gildra/atlas-ui/AtlasButton";
import {AtlasSection} from "@gildra/atlas-ui/AtlasSection";
import {AtlasTable} from "@gildra/atlas-ui/AtlasTable";
import {AuctionProgress} from "@/components/wow/shared/AuctionProgress";
import type {Lang} from "@/lib/i18n-paths";
import {incompatibleTalents} from "@/lib/wow/gear/combatPolicy";
import {foreverEmpty} from "@/lib/wow/gear/foreverOutcome";
import {foreverProgressId} from "@/lib/wow/gear/foreverProgress";
import {formatDps} from "@/lib/wow/gear/formatDps";
import {checkForeverResult,noPurchaseAdvantage} from "@/lib/wow/gear/recommendation";
import type {Destination} from "@/lib/wow/gear/routes";
import {useProgress} from "@/lib/wow/gear/useProgress";
import {waitLabel} from "@/lib/wow/gearFarm/wait";
import {formatNumber} from "@/lib/format";
import {RouteJournal} from "../../shared/RouteJournal";
import {CombatComparison} from "../../shared/combat/CombatComparison";
import {foreverPickerCopy} from "../foreverPickerCopy";
import {instanceName} from "../instanceLocalization";
import {Recommendation} from "../PickerRecommendation";
import {ForeverLibrary} from "./ForeverLibrary";
import {active,comparisonGear,encounterName,foreverSlotLabel,previousSetup,statName,type Damage,type Job,type Winner} from "./pickerModel";
import type {usePicker} from "./usePicker";
import styles from "../foreverPicker.module.css";

/** What the running search is busy with, and how much of it is done. */
function searchStage(job:Job|null,lang:Lang) {
  const t=(en:string,ruText:string)=>lang==="ru"?ruText:en;
  const stage=job?.stage==="done"&&active(job)?t("Checking the result","Перепроверяем результат"):job?.state==="queued"?t("Queue position","Место в очереди")+" · "+((job.ahead??0)+1)+waitLabel(job.waitSeconds,lang==="ru"):
    job?.stage==="market"?t("Loading buyouts","Загружаем цены выкупа"):job?.stage==="weights"?t("Measuring stat weights","Измеряем веса характеристик"):
    job?.stage==="weaponWeights"?t("Measuring weapon DPS by hand","Проверяем вес урона оружия по рукам"):
    job?.stage==="sets"?t("Checking set bonuses","Проверяем бонусы комплектов"):
    job?.stage==="compare"?t("Comparing the leading loadouts","Сравниваем лучшие сборки в разных боях"):
    job?.stage==="simulate" && job.mode==="quick" && job.roundIterations ?
      (job.roundIterations===750?t("Verifying finalists","Проверяем финалистов"):t("Screening loadouts","Отбираем сборки"))+
      " · "+job.roundIterations+t(" fights"," боёв"):
    job?.stage==="simulate"?t("Simulating affordable loadouts","Проверяем сборки в бюджете"):t("Checking the character","Проверяем персонажа");
  const total=job?.mode==="quick"?job.previewCount:Number(job?.domainSize);
  const progress=job?.stage==="weights"&&job.weightsTotal?{completed:job.weightsDone??0,total:job.weightsTotal}:
    job?.stage==="compare"&&job.comparisonCount?{completed:job.comparisons?.length??0,total:job.comparisonCount}:
    job?.stage==="simulate"&&job.mode==="quick"&&job.roundTotal?{completed:job.roundDone??0,total:job.roundTotal}:
    job?.stage==="simulate"&&total&&Number.isSafeInteger(total)?{completed:job.visited??0,total}:null;
  return {stage,progress};
}

/** The search as it runs, its two answers, the numbers behind them, and the kept searches. */
export function PickerResults({picker,lang}:{picker:ReturnType<typeof usePicker>;lang:Lang}) {
  const {job,options,busy,pending,submitted,rotationSpec,talents,applySetup,resetEditor,cancel,resume,open}=picker;
  const copy=foreverPickerCopy[lang];
  const ru=lang==="ru";
  const t=(en:string,ruText:string)=>ru?ruText:en;
  const {stage,progress}=searchStage(job,lang);
  const unresolved=Object.entries(job?.marketCounts??{}).filter(([k])=>k.startsWith("unresolved")).reduce((n,[,v])=>n+v,0);
  const [expiredJob,setExpiredJob]=useState("");
  const expires=job?.marketUpdated?job.expiresAt:undefined;
  const displayed=job?.id;
  useEffect(()=>{
    if(!expires||!displayed)return;
    const timer=setTimeout(()=>setExpiredJob(displayed),Math.max(0,expires*1000-Date.now()));
    return ()=>clearTimeout(timer);
  },[displayed,expires]);
  const historical=!!expires&&expiredJob===displayed;
  const quick=job?.state==="done" && job.domainExhausted ? job.quickComparison : undefined;
  const gap=quick && job?.bestDps ? job.bestDps.dps-quick.bestDps.dps : 0;
  const number=(n:number,digits=2)=>formatNumber(n,lang,digits);
  function accepted(row?:Winner|null) {
    if (!row?.changes.length || (row.copper>0 && (pending || historical))) return null;
    try {
      return checkForeverResult(row,job?.slots??[],job?.budgetCopper??0) ? row : null;
    } catch { return null; }
  }
  const previous=previousSetup(job);
  const reusable=previous&&previous.combatPolicy.spec===rotationSpec&&
    !incompatibleTalents(previous.combatPolicy,talents)?previous:undefined;
  const bestDps=accepted(job?.bestDps), bestValue=accepted(job?.bestValue);
  const checks=useProgress("forever",options?.signedIn?job?.profileKey??"":"");
  const destinations=new Map<string,Destination>();
  if(job?.state==="done")for(const change of bestDps?.changes??[]) {
    const id=foreverProgressId(change.item);
    if(!id||checks.done.includes(id))continue;
    for(const src of change.sources??[]) {
      const place=destinations.get(src.location)??{id:src.location,name:instanceName(src.zone,lang),items:[]};
      if(!place.items.some(x=>x.id===id))place.items.push({id,name:change.name??String(id)});
      destinations.set(src.location,place);
    }
  }
  const measured=[...(job?.weights??[]),...(job?.weaponWeights??[])];
  const damage=(d?:Damage)=>d?<>{number(d.dps)} <small>({d.gain>0?"+":""}{number(d.gain)})</small></>:"—";
  return <>
    {job && <AtlasSection id="auction-results" title={pending?t("Best so far","Лучшие на данный момент"):t("Search results","Результаты подбора")}>
      {pending ? <div className={styles.status}><AuctionProgress key={job.id} stageKey={(job.stage??job.state)+String(job.roundIterations??"")} locale={lang} label={stage} counted={progress}/>
        <AtlasButton variant="secondary" disabled={busy} onClick={cancel}>{t("Stop search","Остановить")}</AtlasButton></div> :
        <p role="status">{job.state==="done"?(job.domainExhausted?t("All eligible combinations checked.","Проверены все допустимые сочетания."):
          t("Quick search complete.","Быстрый подбор завершён.")):t("Search incomplete.","Поиск не завершён.")} {job.reason==="Auction offers changed. Run the search again." ? t(job.reason,"Лоты изменились. Запустите поиск заново.")
          : job.reason==="Auction listings unavailable. Choose another auction house." ? t(job.reason,"Список лотов недоступен. Выберите другой аукцион.")
          : job.reason==="Enhancement prices unavailable. Try without enhancements." ? t(job.reason,"Цены на улучшения недоступны. Попробуйте без чар и камней.")
          : job.reason}</p>}
      {!pending && job.canResume && <AtlasButton variant="secondary" disabled={busy} onClick={resume}>
        {t("Resume search","Продолжить подбор")}</AtlasButton>}
      {job.state==="done"&&job.rotationEncounter&&<div data-result-rotation>
        <p>{t("Rotation used","Ротация в расчёте")} · {job.combatPolicy
          ?!previous?t("Unsupported configuration","Настройки не поддерживаются"):
            previous.combatPolicy.mode==="priority"?t("My priorities","Мои приоритеты"):t("My abilities","Мои способности")
          :t("Default","Стандартная")}
          {job.rotationEncounter.scenario==="profile"&&" · "+t("Imported encounter","Бой из профиля")+" · "+job.rotationEncounter.fightLengthSeconds+t(" s"," с")+" × "+job.rotationEncounter.targets}</p>
        {previous&&(reusable?<AtlasButton size="sm" disabled={busy||pending} onClick={()=>{
          applySetup(reusable);
          resetEditor();
          document.getElementById("fa-scenario")?.focus();
        }}>{reusable.encounter?t("Copy rotation and encounter to form","Перенести ротацию и бой в форму"):
          t("Copy rotation and use current profile encounter","Перенести ротацию и взять бой из текущего профиля")}</AtlasButton>:
          <small>{t("Select a compatible specialization and talents to reuse this rotation.",
            "Для переноса ротации выберите совместимую специализацию и таланты.")}</small>)}
      </div>}
      {job.primary && <p>{t("Main encounter","Основной бой")} · {encounterName(job.primary,lang)}</p>}
      {job.mode==="full" && job.domainSize && <p>{t("Combinations visited","Просмотрено сочетаний")} · {(job.visited??0).toLocaleString(lang)} / {BigInt(job.domainSize).toLocaleString(lang)}</p>}
      {job.bankImport&&<p data-bank-import>{copy.bankResult}</p>}
      {job.manualBags&&<p data-manual-bags>{copy.bagResult}</p>}
      {((job.inventoryCount??0)+(job.inventorySkipped??0)>0)&&<p>{t("Owned copies","Свои вещи")} · {job.inventoryCount} / {t("Skipped","Пропущено")} · {job.inventorySkipped}</p>}
      {job.marketUpdated && <p>{t("Prices","Цены")} · EU {job.house} · {new Date(job.marketUpdated).toLocaleString(lang)}
        {job.commodityUpdated && job.commodityUpdated!==job.marketUpdated && <> · {t("Enhancements","Улучшения")} {new Date(job.commodityUpdated).toLocaleString(lang)}</>}
        {historical && <strong> · {t("Historical prices. Search again to check availability.","Цены устарели. Запустите подбор заново для проверки лотов.")}</strong>}
        {job.expiresAt && !historical && <> · {t("Valid until","Действуют до")} {new Date(job.expiresAt*1000).toLocaleTimeString(lang)}</>}</p>}
      {(pending||job.state==="done")&&<div className={styles.results}><Recommendation emptyMessage={historical && job.bestDps?.copper ? t("Refresh auction prices to verify this purchase.","Обновите цены повторным поиском.") : foreverEmpty(job,lang)} engineRevision={job.engineRevision} effectRevision={job.effectRevision} key={job.id+"-dps"} checks={options?.signedIn?checks:undefined} observedRates={job.observedRates} records={job.records} lang={lang} native={job.native} setEffect={job.setEffects?.bestDps} row={bestDps} finished={job.state==="done"}/>{job.source!=="loot" && <Recommendation emptyMessage={historical ? t("Refresh auction prices to verify this purchase.","Обновите цены повторным поиском.") : t("No paid upgrade confirmed.","Платного улучшения не найдено.")} engineRevision={job.engineRevision} effectRevision={job.effectRevision} key={job.id+"-value"} checks={options?.signedIn?checks:undefined} observedRates={job.observedRates} records={job.records} lang={lang} native={job.nativeValue} setEffect={job.setEffects?.bestValue} row={bestValue} freeLead={noPurchaseAdvantage(bestDps,bestValue)} finished={job.state==="done"} value/>}</div>}
      {job.scored!==undefined && <p>{t("Verified loadouts","Проверено сборок")} · {job.scored.toLocaleString(lang)}
        {job.mode==="quick" && !!(job.cut32||job.cut100) && <> · {t("Screened out","Отсеяно")} {((job.cut32??0)+(job.cut100??0)).toLocaleString(lang)}</>}
        {job.simulationFights!==undefined && <> · {t("Loadout fights","Боёв для сборок")} {job.simulationFights.toLocaleString(lang)}</>}</p>}
      <RouteJournal sync={options?.signedIn&&job.profileKey?checks:undefined} key={job.id} ru={ru} places={[...destinations.values()]}/>
      {checks.failed && <p role="status">{t("Review the latest checks and retry.","Проверьте отметки и повторите изменение.")}</p>}
      {quick && job.bestDps && <div className={styles.weights}>
        <AtlasTable bare label={copy.compareTitle} caption={copy.compareTitle} rowKey={row=>row[0]} rows={[
          [copy.verified, number(quick.scored??0), number(job.scored??0)],
          [copy.bestDps, number(quick.bestDps.dps), number(job.bestDps.dps)],
          [copy.priceGold, number(quick.bestDps.copper/10000,4), number(job.bestDps.copper/10000,4)],
          [copy.bestPerGold, ...[quick,job].map(result=>result.bestValue?.gainPerGold!=null
            ? number(result.bestValue.gainPerGold,4) : "—")],
        ]} columns={[
          {key:"name",header:copy.searchMode,rowHeader:true,cell:row=>row[0]},
          {key:"quick",header:copy.quickMode,numeric:true,cell:row=>row[1]},
          {key:"full",header:copy.fullMode,numeric:true,cell:row=>row[2]},
        ]}/>
        <p>{gap>0 ? <>
          {copy.quickGap} {number(gap,4)} DPS ({number(100*gap/job.bestDps.dps,3)}%)
        </> : copy.sameMaximum}</p>
      </div>}
      {!!job.comparisons?.length && <AtlasTable bare layout="cards" className={styles.weights} label={t("DPS in other encounters","DPS в других боях")}
        caption={t("DPS in other encounters","DPS в других боях")} rows={job.comparisons} rowKey={row=>encounterName(row,lang)} columns={[
          {key:"encounter",header:t("Encounter","Бой"),rowHeader:true,cell:row=>encounterName(row,lang)},
          {key:"equipped",header:t("Equipped","Сейчас"),numeric:true,cell:row=>number(row.baselineDps)},
          {key:"dps",header:t("Highest DPS","Максимум DPS"),numeric:true,cell:row=>damage(row.bestDps)},
          {key:"value",header:t("Best value","Выгода за золото"),numeric:true,cell:row=>damage(row.bestValue)},
        ]}/>}
      {!!measured.length && <details className={styles.weights}><summary>{t("Stat weights for this character","Веса характеристик этого персонажа")}</summary>
        <p>{t("DPS gained per point when adding 4 or 14 points to this character. ± shows one standard error across paired fights.",
          "Прирост DPS за единицу при добавлении 4 или 14 очков к текущей сборке. Знак ± показывает стандартную ошибку по парным боям.")}</p>
        <AtlasTable bare label={t("Stat weights for this character","Веса характеристик этого персонажа")}
          rows={[...new Set(measured.map(w=>w.stat))]} rowKey={stat=>stat} columns={[
            {key:"stat",header:t("Stat","Характеристика"),rowHeader:true,cell:stat=>statName(stat,lang)},
            ...[4,14].map(step=>({key:String(step),header:"+"+step,numeric:true,cell:(stat:string)=>{
              const w=measured.find(x=>x.stat===stat && x.step===step);
              return w ? <>{formatDps(w.dpsPerUnit,lang,3)}<small> ± {formatDps(w.standardError,lang,3)}</small></> : "—";
            }})),
          ]}/>
      </details>}
      {!!unresolved && <details className={styles.note}>
        <summary>{t("Auction data for all slots","Данные аукциона по всем слотам")}</summary>
        <p>{t("Listings excluded before slot selection because the exact item variant was unknown","До отбора по слотам исключены лоты с неопределённым вариантом предмета")} · {unresolved.toLocaleString(lang)}</p>
      </details>}
    </AtlasSection>}
    <CombatComparison slotName={slot=>foreverSlotLabel(slot,ru)} edition="forever" ru={ru} result={job?.state==="done"&&(!job.combatPolicy||previous)&&job.comparisonKey&&job.rotationEncounter&&job.bestDps&&job.baselineDps!==undefined?{
      jobId:job.id,replay:submitted?.id===job.id?submitted.replay:undefined,
      scope:JSON.stringify([job.comparisonKey,job.engineRevision,job.effectRevision]),market:job.marketUpdated,
      policy:previous?.combatPolicy,encounter:job.rotationEncounter,baseline:job.baselineDps,se:job.baselineSE,
      ...comparisonGear(job.bestDps),
      valueSet:job.source!=="loot"&&bestValue?comparisonGear(bestValue):undefined,
    }:undefined}/>
    {options?.saved&&<ForeverLibrary initial={options.saved} job={job} ru={ru} open={open}/>}
  </>;
}
