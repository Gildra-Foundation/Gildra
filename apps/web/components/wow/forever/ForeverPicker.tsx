"use client";
import {useSearchParams} from "next/navigation";
import {AtlasButton} from "@gildra/atlas-ui/AtlasButton";
import {AtlasCheckbox,AtlasField,AtlasInput,AtlasSelect} from "@gildra/atlas-ui/AtlasField";
import {AtlasSection} from "@gildra/atlas-ui/AtlasSection";
import {AtlasSegmented} from "@gildra/atlas-ui/AtlasSegmented";
import type {Hero} from "@/lib/arcana/model";
import type {Lang} from "@/lib/i18n-paths";
import {CombatEditor,DurationPresets} from "../shared/combat/CombatEditor";
import {foreverPickerCopy,marketLabel,pickerFailure} from "./foreverPickerCopy";
import {LocationChoice,SlotChoice} from "./picker/PickerChoices";
import {encounterName,encounters,names,preset,scenarios} from "./picker/pickerModel";
import {PickerResults} from "./picker/PickerResults";
import {guideDemo,guideProfile,guideSlot} from "./picker/guideProfile";
import {usePicker} from "./picker/usePicker";
import {ForeverSkeleton} from "./shared/ForeverStates";
import styles from "./foreverPicker.module.css";

export {rotationReplay} from "./picker/pickerModel";

export function ForeverPicker({lang}:{lang:Lang}) {
  const params = useSearchParams();
  const dungeon = params.get("dungeon");
  const guide = guideProfile(params, lang);
  const slot = dungeon ? guideSlot(params.get("lootSlot")) : undefined;
  return <PickerForm key={JSON.stringify([dungeon, guide, slot])} lang={lang} dungeon={dungeon} guide={guide} slot={slot} />;
}

function EncounterNumber({id,label,min,max,value,setValue,lang}:{
  id:string;label:string;min:number;max:number;value:string;setValue:(value:string)=>void;lang:Lang;
}) {
  const number=Number(value);
  const invalid=!Number.isInteger(number)||number<min||number>max;
  const help=<span id={id+"-help"}>{invalid && foreverPickerCopy[lang].integerHint}{min}–{max}</span>;
  return <AtlasField htmlFor={id} label={label} hint={help} error={invalid && help}>
    <AtlasInput id={id} type="number" inputMode="numeric" required min={min} max={max} value={value}
      aria-invalid={invalid || undefined} aria-describedby={id+"-help"} onChange={e=>setValue(e.target.value)}
      onInvalid={event=>{
        event.preventDefault();
        const field=event.currentTarget;
        if(field.form?.querySelector("input:invalid")!==field) return;
        field.focus({preventScroll:true});
        field.scrollIntoView({block:"center"});
      }}/>
  </AtlasField>;
}

export function PickerForm({lang,dungeon,hero,guide,slot}:{lang:Lang;slot?:number;dungeon:string|null;hero?:Hero;guide?:ReturnType<typeof guideProfile>}) {
  const copy=foreverPickerCopy[lang];
  const ru=lang==="ru";
  const t=(en:string,ruText:string)=>ru?ruText:en;
  const picker=usePicker({lang,dungeon,hero,guide,slot});
  const {options,forever,useMain,demo,choose,file,resetImport,inventory,changeInventory,storage,confirmedBags,setConfirmedBags,
    source,changeSource,locations,setLocations,hasRolls,randomProperties,setRandomProperties,faction,house,setHouse,budget,setBudget,invalidBudget,
    selected,changeSlots,mode,setMode,scenario,setScenario,seconds,setSeconds,targets,setTargets,primary,sameAsPrimary,compare,setCompare,
    rotationSpec,character,talents,combatPolicy,invalidPolicy,applySetup,editorKey,busy,pending,waiting,stopWaiting,error,submit,retry}=picker;
  const failure=pickerFailure(error,lang);
  const action=!options ? t("Loading…","Загрузка…") : busy||pending ? t("Searching…","Идёт поиск…")
    : !demo&&!file ? t("Choose a file","Выберите файл")
    : !demo&&storage&&!confirmedBags ? t("Confirm inventory","Подтвердите вещи")
    : source!=="market"&&!locations.length ? t("Select a location","Выберите локацию")
    : invalidBudget ? copy.fixBudget
    : !selected.length ? t("Select slots","Выберите слоты") : t("Find gear","Подобрать экипировку");
  if (!options && !error) return <AtlasSection id="auction-search">
    <ForeverSkeleton lang={lang} count={5} />
  </AtlasSection>;
  return <div className={styles.body}>
    <AtlasSection id="auction-search">
      <form className={styles.form} data-source={source} inert={!options} onSubmit={submit}>
        {!hero && <AtlasField className={styles.wide} htmlFor="fa-profile"
          hint={guide && options && !useMain && !demo && !file && !guideDemo(guide, options.profiles) ? guide.label + ". " + copy.noExample : undefined}
          label={t("Character","Персонаж")}>
          <AtlasSelect id="fa-profile" disabled={!options} value={useMain?"main":demo} onChange={e=>{resetImport(null);choose(e.target.value);}}>
            {!options && <option value={demo}>{t("Loading…","Загрузка…")}</option>}
            {forever && <option value="main">{forever.name} · {forever.realm}</option>}
            <option value="">{t("Import my WoWSims JSON","Загрузить свой JSON WoWSims")}</option>
            {(options?.profiles??[]).map(x=><option key={x.id} value={x.id}>{t("Example","Пример")} · {names[x.id]?.[ru?1:0]??x.id}</option>)}
          </AtlasSelect>
        </AtlasField>}
        {!demo && !useMain && <AtlasField className={styles.wide} htmlFor="fa-file" label={t("WoWSims JSON","Файл WoWSims")} hint={t("Include equipment, an explicit APL rotation and encounter settings.","Включите экипировку, ротацию с явным списком действий APL и настройки боя.")}>
          <input required id="fa-file" type="file" accept=".json,application/json" onChange={e=>resetImport(e.target.files?.[0]??null)} />
        </AtlasField>}
        {!demo && file && <details className={styles.compare}>
          <summary>{t("Add bags and bank","Добавить сумки и банк")}</summary>
          <p><a download href="/downloads/WowArcanaForever-1.0.0.zip">{copy.bankAddon}</a> · {copy.bankCommand} <code>/warcanabank</code></p>
          <p>{copy.bagHint}</p>
          <textarea id="fa-inventory" aria-label={copy.bagLabel} maxLength={262144}
            value={inventory} onChange={e=>changeInventory(e.target.value)} style={{width:"100%"}}/>
          {storage?.kind==="invalid"&&<p role="alert">{copy.bagError}</p>}
          {storage&&storage.kind!=="invalid"&&<>
            {storage.kind==="bank"?<p data-bank-preview><bdi>{storage.name} · {storage.realm}</bdi>
              <br/>{copy.bags} · {storage.bags} / {copy.bank} · {storage.bank}</p>:<p>{copy.bagMissing}</p>}
            <AtlasCheckbox id="fa-confirm-bags" checked={confirmedBags} onCheckedChange={setConfirmedBags}
              label={storage.kind==="bank"?copy.bankConfirm:copy.bagConfirm}/>
          </>}
        </details>}
        {hero ? <AtlasSegmented fullWidth className={styles.wide} value={source}
          aria-label={t("Where to look","Где искать")} onValueChange={changeSource}
          options={[
            {value:"market",label:t("Auction","Аукцион")},
            {value:"loot",label:t("Dungeons and raids","Подземелья и рейды")},
            {value:"combined",label:t("Both","Вместе")},
          ]} /> : <AtlasField className={styles.wide} htmlFor="fa-source" label={t("Where to look","Где искать")}>
          <AtlasSelect id="fa-source" value={source} onChange={e=>changeSource(e.target.value)}>
            <option value="market">{t("Auction house","Аукцион")}</option>
            <option value="loot">{t("Dungeons and raids","Подземелья и рейды")}</option>
            <option value="combined">{t("Auction house and drops","Аукцион и добыча")}</option>
          </AtlasSelect>
        </AtlasField>}
        {source!=="loot" && <>
        <AtlasField className={styles.wide} htmlFor="fa-market" label={t("Auction · EU","Аукцион · EU")}>
          <AtlasSelect id="fa-market" value={house} onChange={e=>setHouse(Number(e.target.value))}>
            {!options && <option value={0}>{t("Loading markets…","Загружаем аукционы…")}</option>}
            {options?.houses.filter(h=>!faction||h.faction===faction||h.faction===3).map(h=><option key={h.id} value={h.id}>
              {marketLabel(h,lang)}
            </option>)}
          </AtlasSelect>
        </AtlasField>
        <AtlasField className={styles.wide} htmlFor="fa-budget" label={t("Budget, gold","Бюджет, золото")}
          hint={<span id="fa-budget-help">{copy.budgetRange}</span>}
          error={invalidBudget && <span id="fa-budget-help">{copy.budgetError}</span>}>
          <AtlasInput id="fa-budget" aria-invalid={invalidBudget || undefined} aria-describedby="fa-budget-help"
            type="number" inputMode="numeric" min={0} max={10000000} step={1} required value={budget} onChange={e=>setBudget(e.target.value)} />
        </AtlasField>
        </>}
        <LocationChoice shown={source!=="market"} lang={lang} dungeon={dungeon} options={options} locations={locations} setLocations={setLocations}
          hasRolls={hasRolls} randomProperties={randomProperties} setRandomProperties={setRandomProperties}/>
        <SlotChoice lang={lang} selected={selected} onChange={changeSlots}/>
        <AtlasField className={styles.encounter} htmlFor="fa-mode" label={copy.searchMode} hint={mode==="quick"?undefined:
          mode==="enhanced"?t("Includes enchants, armor kits and scopes. May take hours.",
            "С чарами, накладками и прицелами. Может занять часы."):copy.fullHint}>
          <AtlasSelect id="fa-mode" value={mode} onChange={e=>setMode(e.target.value)}>
            <option value="quick">{t("Estimate","Оценка")}</option>
            <option value="full">{t("Full","Полный")}</option>
            {source!=="loot" && <option value="enhanced">{t("Full + enchants","Полный + чары")}</option>}
          </AtlasSelect>
        </AtlasField>
        <AtlasField className={styles.encounter} htmlFor="fa-scenario" label={t("Main encounter","Основной бой")}>
          <AtlasSelect id="fa-scenario" value={scenario} onChange={e=>{
            const name=e.target.value as typeof scenario;
            setScenario(name);
            if(name!=="profile"){
              setSeconds(String(encounters[name].seconds)); setTargets(String(encounters[name].targets));
            }
          }}>
            <option value="profile">{t("Profile","Из профиля")}</option>
            {scenarios.map(name=><option key={name} value={name}>{encounters[name][ru?"ru":"en"]}</option>)}
          </AtlasSelect>
        </AtlasField>
        {scenario!=="profile" && <EncounterNumber id="fa-seconds" label={t("Duration, s","Длительность, с")}
          min={30} max={600} value={seconds} setValue={setSeconds} lang={lang}/>}
        {scenario==="aoe" && <EncounterNumber id="fa-targets" label={t("Targets","Число целей")}
          min={1} max={8} value={targets} setValue={setTargets} lang={lang}/>}
        <div className={`${styles.wide} ${styles.lengths}`}><span>{t("Fight length","Длительность боя")}</span><DurationPresets ru={ru} value={primary?.fightLengthSeconds} set={n=>{
          if(scenario==="profile"){setScenario("single-target");setTargets("1");}setSeconds(String(n));
        }}/></div>
        {rotationSpec&&<CombatEditor spec={rotationSpec} key={editorKey} character={character} edition="forever" ru={ru} talents={talents}
          signedIn={!!options?.signedIn} locked={busy||pending} combatPolicy={combatPolicy} encounter={primary}
          onChange={applySetup}/>}
        <details className={styles.compare}>
          <summary>{t("Compare encounters","Сравнить бои")}</summary>
          <div>{scenarios.filter(x=>!sameAsPrimary(x)).map(name=>
            <AtlasCheckbox key={name} id={"fa-compare-"+name} label={encounterName(preset(name),lang)} checked={compare.includes(name)}
              onCheckedChange={checked=>setCompare(old=>checked?[...old,name]:old.filter(x=>x!==name))}/>)}</div>
        </details>
        <div className={styles.action}><AtlasButton type="submit" variant="primary" disabled={invalidBudget||invalidPolicy||(!demo&&(!file||!!storage&&!confirmedBags))||!options||!selected.length||(source!=="loot"&&!house)||(source!=="market"&&!locations.length)||busy||pending}>{action}</AtlasButton></div>
      </form>
      {waiting && <div className={styles.action} data-admission>
        <span role="status">{t("Queue full. Retrying automatically…","Очередь заполнена. Повторим автоматически…")}</span>
        <AtlasButton variant="ghost" onClick={stopWaiting}>{t("Stop waiting","Не ждать")}</AtlasButton>
      </div>}
      {error && <p role="alert">{failure.text} {(!options||failure.open) &&
        <AtlasButton variant="ghost" onClick={()=>retry(!!failure.open)}>
          {failure.open??t("Retry","Повторить")}
        </AtlasButton>}</p>}
    </AtlasSection>
    <PickerResults picker={picker} lang={lang}/>
  </div>;
}
