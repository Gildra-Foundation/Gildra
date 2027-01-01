import {useCallback,useEffect,useEffectEvent,useMemo,useRef,useState,type FormEvent,type SetStateAction} from "react";
import type {Hero} from "@/lib/arcana/model";
import {currentOwner,useArcana} from "@/lib/arcana/store";
import type {Lang} from "@/lib/i18n-paths";
import {admit} from "@/lib/wow/gear/admit";
import {defaultHouse,foreverCalibration,foreverEndpoint as endpoint,foreverFaction} from "@/lib/wow/gear/characterCalibration";
import {incompatibleTalents,parseCombatPolicy,type CombatPolicy,type CombatSetup} from "@/lib/wow/gear/combatPolicy";
import {foreverControls} from "@/lib/wow/gear/foreverControls";
import {foreverStorage} from "@/lib/wow/gear/foreverStorage";
import {parseSimcExport} from "@/lib/wow/gear/simcImport";
import {useAuctionCalibration} from "@/lib/wow/gear/useAuctionCalibration";
import {guideDemo,type guideProfile} from "./guideProfile";
import {foreverPickerCopy} from "../foreverPickerCopy";
import {pickerLocations,rememberSearch,restoreSearch,validSlots} from "../foreverPickerRestore";
import {clearPickerSwitch,readPickerSwitch,savePickerSwitch} from "./pickerLocale";
import {active,api,encounters,preset,rotationReplay,validBudget,type Job,type Options,type Scenario} from "./pickerModel";

/** Everything the search form holds: whose character it is, what to look for, the search that runs and the one restored. */
export function usePicker({lang,dungeon,hero,guide:requested,slot}:{lang:Lang;slot?:number;dungeon:string|null;hero?:Hero;guide?:ReturnType<typeof guideProfile>}) {
  const copy=foreverPickerCopy[lang];
  const t=(en:string,ruText:string)=>lang==="ru"?ruText:en;
  const [scenario,setScenario]=useState<Scenario|"profile">("profile");
  const [seconds,setSeconds]=useState("120"), [targets,setTargets]=useState("1");
  const [compare,setCompare]=useState<Scenario[]>([]);
  const primary=scenario==="profile"?undefined:{scenario,fightLengthSeconds:Number(seconds),targets:Number(targets)};
  const sameAsPrimary=(name:Scenario)=>primary?.scenario===name && primary.fightLengthSeconds===encounters[name].seconds && primary.targets===encounters[name].targets;
  const [options,setOptions]=useState<Options|null>(null);
  const {account} = useArcana();
  const forever = hero ?? account.forever;
  const heroKey = hero ? "arcana:"+currentOwner()+":"+hero.id : undefined;
  const [incoming] = useState(()=>hero ? undefined : readPickerSwitch(lang,dungeon));
  const handoff = useRef(incoming);
  const [choice,choose] = useState<string | undefined>(incoming?.choice);
  const fromLoot = !!requested || slot !== undefined;
  const matchesMain = !requested || (!requested.spec && forever?.className === requested.player);
  const useMain = !!forever?.profile && ((choice===undefined && matchesMain) || choice==="main");
  const defaultDemo = requested ? guideDemo(requested, options?.profiles ?? []) : "warrior-fury";
  const selectedHero = useMain || hero ? forever?.id : undefined;
  const demo = hero || useMain ? "" : choice==="main" ? "" : choice??defaultDemo;
  const [preferredHouse,setHouse]=useState(0), [budget,setBudget]=useState("10000");
  const [inventory,setInventory]=useState("");
  const [confirmedBags,setConfirmedBags]=useState(false);
  const storage=useMemo(()=>foreverStorage(inventory),[inventory]);
  function resetImport(next:File|null) {
    setFile(next);
    setInventory("");
    setConfirmedBags(false);
  }
  const [upload,setFile]=useState<File|null>(null),
 [selected,setSelected]=useState<number[]>([]), [mode,setMode]=useState("quick");
  const file = useMemo(()=>useMain && forever ? new File([JSON.stringify(forever.profile)],"profile.json",{type:"application/json"}) : upload,[useMain,forever,upload]);
  const [loaded,setLoaded]=useState<{file:File; profile:unknown}>();
  useEffect(()=>{
    if(!upload||upload.size>250*1024)return;
    let active=true;
    void upload.text().then(text=>{if(active)setLoaded({file:upload,profile:JSON.parse(text)});}).catch(()=>{});
    return ()=>{active=false;};
  },[upload]);
  type Warrior={name?:string;dpsWarrior?:object;talentsString?:string};
  const sourceProfile=(useMain?forever?.profile:loaded?.file===upload?loaded?.profile:undefined) as
    {player?:Warrior;raid?:{parties?:{players?:Warrior[]}[]}}|undefined;
  const actor=sourceProfile?.raid?.parties?.[0]?.players?.[0]??sourceProfile?.player;
  const fury=demo==="warrior-fury"||(!demo&&actor?.dpsWarrior&&typeof actor.talentsString==="string"&&
    /^[0-5]*-[0-5]{17}1(?:-[0-5]*)?$/.test(actor.talentsString));
  const rotationSpec=fury?"warrior-fury":demo?(Object.hasOwn(foreverControls,demo)?demo:undefined):
    Object.keys(foreverControls).find(id=>actor&&foreverControls[id].actor in actor&&foreverControls[id].talents===actor.talentsString);
  const character=demo?"demo:"+demo:useMain?"hero:"+forever?.id:"file:"+(actor?.name||upload?.name);
  const scope=JSON.stringify([character,rotationSpec,demo?null:actor?.talentsString]);
  const [rotation,changeRotation]=useState<{scope:string;policy?:CombatPolicy}>();
  const combatPolicy=rotationSpec&&rotation?.scope===scope?rotation.policy:undefined;
  const invalidPolicy=combatPolicy?.rules.length===0||incompatibleTalents(combatPolicy,demo?undefined:actor?.talentsString);
  const [editorVersion,resetEditor]=useState(0);
  function applySetup(next:CombatSetup){
    changeRotation({scope,policy:next.combatPolicy});
    setScenario(next.encounter?.scenario??"profile");
    if(next.encounter){setSeconds(String(next.encounter.fightLengthSeconds));setTargets(String(next.encounter.targets));}
  }
  const [submitted,setSubmitted]=useState<{id:string;replay:ReturnType<typeof rotationReplay>}>();
  const [job,setJob]=useState<Job|null>(null), [jobId,setJobId]=useState(""), [busy,setBusy]=useState(false);
  const [error,setError]=useState(""), [reload,setReload]=useState({openCurrent:false});
  const stopWaiting=useRef<(()=>void)|null>(null);
  const [waiting,setWaiting]=useState(false);
  const pendingSlots=useRef<string | undefined>(undefined);
  const mounted=useRef(false);
  useEffect(()=>{
    mounted.current=true;
    return ()=>{mounted.current=false;stopWaiting.current?.();};
  },[]);
  const [source,setSource]=useState("market");
  function changeSource(next:string) {
    setSource(next);
    if (next==="loot" && mode==="enhanced") setMode("full");
  }
  const [randomProperties,setRandomProperties]=useState(false);
  const [locations,setLocations]=useState<string[]>([]);
  const hasRolls=source!=="market"&&!!options?.locations?.some(x=>x.count>0&&locations.includes(x.id)&&x.randomCount);
  const faction=useMain ? foreverFaction(forever?.profile) : options?.profiles.find(x=>x.id===demo)?.faction;
  // The slots the player touched win over the ones a restored search brings later.
  const changeSlots=useCallback((next:SetStateAction<number[]>)=>{
    pendingSlots.current=undefined;
    setSelected(next);
  },[setSelected]);
  useEffect(()=>{
    let live=true;
    api<Options>(endpoint).then(async o=>{
      if(!live) return;
      const {availableIds,guide} = pickerLocations(o.locations,reload.openCurrent ? null : dungeon);
      const restored = (fromLoot || (useMain && !heroKey)) && !reload.openCurrent ? null : await restoreSearch(o.latest,guide,async id=>{
        if(!live) return null;
        try { return await api<Job>(endpoint+"?id="+encodeURIComponent(id)); }
        catch(e) {
          const message=(e as Error).message;
          if(message==="Search not found" || message.includes("browser session")) return null;
          throw e;
        }
      }, reload.openCurrent ? undefined : heroKey);
      if(!live) return;
      setOptions(o);
      const previous = restored?.job;
      if (!previous && useMain) {setJob(null);setJobId("");}
      const places = previous?.locations?.filter(id=>availableIds.has(id)) ?? [];
      if(guide && !places.length) places.push(guide);
      setSource(!places.length ? "market" : previous?.source==="combined" ? "combined" : "loot");
      setLocations(places);
      setRandomProperties(!!previous?.randomProperties);
      pendingSlots.current = restored?.slots ? undefined : previous?.id;
      setSelected(restored?.slots ?? (guide && slot !== undefined ? [slot] : []));
      if(previous) {
        if(previous.mode) setMode(previous.enhanced ? "enhanced" : previous.mode);
        if(previous.house) setHouse(previous.house);
        if(previous.source!=="loot" && previous.budgetCopper!=null) setBudget(String(previous.budgetCopper/10000));
        setJob(previous);
        setJobId(previous.id);
      }
      // The visible form at language switch wins over an older search, including a queued job.
      const draft = handoff.current;
      if(draft) {
        clearPickerSwitch();
        if(draft.choice!=="main" || useMain) handoff.current=undefined;
        if(draft.choice && draft.choice!=="main" && !o.profiles.some(x=>x.id===draft.choice)) choose(undefined);
        pendingSlots.current=undefined;
        setSelected(draft.selected);
        setSource(draft.source);
        setLocations(draft.locations.filter(id=>availableIds.has(id)));
        setRandomProperties(draft.randomProperties);
        setHouse(draft.house);
        setBudget(draft.budget);
        setMode(draft.mode);
        setScenario(draft.scenario);
        setSeconds(draft.seconds);
        setTargets(draft.targets);
        setCompare(draft.compare);
      }
    }).catch(e=>{if(live) setError(e.message)});
    return ()=>{live=false};
  },[reload,dungeon,useMain,selectedHero,heroKey,fromLoot,slot]);
  const validHouses=options?.houses.filter(h=>!faction||h.faction===faction||h.faction===3)??[];
  const house=validHouses.some(h=>h.id===preferredHouse)?preferredHouse:
    (validHouses.find(h=>h.id===defaultHouse(faction))??validHouses[0])?.id??0;
  const rememberLanguageChange=useEffectEvent((event:MouseEvent)=>{
    if(!options || hero || event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link=event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[hreflang]") : null;
    const target=lang==="en"?"ru":"en";
    if(!link || link.hreflang!==target || link.origin!==location.origin ||
      link.pathname.replace(/^\/ru(?=\/)/,"")!=="/wow/forever/auction") return;
    savePickerSwitch(target,dungeon,{choice:useMain?"main":demo,source,locations,randomProperties,house,budget,
      selected,mode,scenario,seconds,targets,compare});
  });
  useEffect(()=>{
    document.addEventListener("click",rememberLanguageChange,true);
    return ()=>document.removeEventListener("click",rememberLanguageChange,true);
  },[]);
  // A restored completed job is already loaded. Only poll active or newly opened searches.
  const pollId = job?.id===jobId && !active(job) ? "" : jobId;
  // Prepare saved characters and explicitly chosen demos only. Files and
  // inventory remain in the browser until the player submits the search.
  const prepareProfile = useMain && options?.signedIn ? forever?.profile : undefined;
  const prepareDemo = demo && choice === demo ? demo : undefined;
  const invalidBudget = source!=="loot" && !validBudget(budget);
  const eligible = !invalidBudget && !invalidPolicy && options && house && source==="market" && Number(budget)>0 && !busy && !pollId &&
    (prepareProfile || prepareDemo);
  useAuctionCalibration(endpoint, !options && !error ? undefined : eligible ? foreverCalibration({
    profile:prepareProfile, demo:prepareDemo, house, budgetGold:Number(budget), encounter:primary, combatPolicy,
  }) : null);
  useEffect(()=>{
    if(!pollId) return;
    let live=true, timer:ReturnType<typeof setTimeout>;
    const started=Date.now();
    async function read() {
      try {
        const j=await api<Job>(endpoint+"?id="+pollId);
        if(!live) return;
        if (pendingSlots.current === pollId && validSlots(j.slots)) {
          pendingSlots.current = undefined;
          setSelected(j.slots);
        }
        setJob(j); setError("");
        const age=Date.now()-started;
        if(active(j))timer=setTimeout(read,age<3500?400:age<8000?800:1500);
      } catch(e) {
        if(!live) return;
        const message=(e as Error).message;
        if(message==="Search not found" || message.includes("browser session")) {
          setJobId(""); setJob(null);
        } else { setError(message); timer=setTimeout(read,4000); }
      }
    }
    void read();
    return ()=>{live=false;clearTimeout(timer)};
  },[pollId]);
  async function submit(event:FormEvent) {
    event.preventDefault();
    if(invalidBudget)return;
    setBusy(true); setError("");
    try {
      if(!demo && (!file||file.size>250*1024)) throw new Error(t("Select a WoWSims JSON up to 250 KiB.","Выберите JSON WoWSims до 250 КиБ."));
      const profile=demo?undefined:JSON.parse(await file!.text());
      let owned;
      if(!demo && inventory.trim()) {
        if(storage) {
          const name=(profile?.raid?profile.raid.parties?.[0]?.players?.[0]:profile?.player)?.name;
          if(typeof name!=="string"||!name.trim()) throw new Error(copy.namedProfile);
          if(!confirmedBags) throw new Error(copy.confirmOwner);
          if(storage.kind==="invalid")throw new Error(copy.bagError);
          if(storage.kind==="bank"){
            if(storage.name.toLowerCase()!==name.toLowerCase())throw new Error(copy.bankMismatch);
            owned={...storage.data,confirmed:true};
          }else owned={format:"wowsims-bags",edition:"forever",name,confirmed:true,export:storage.data};
        } else owned=parseSimcExport(inventory,"forever");
      }
      if(invalidPolicy)throw new Error(t("Check your selected abilities.","Проверьте выбранные способности."));
      const body={combatPolicy:combatPolicy?parseCombatPolicy(combatPolicy,"forever"):undefined,source,locations:source==="market"?[]:locations,house,budgetGold:source==="loot"?0:Number(budget),mode:mode==="enhanced"?"full":mode,
        ...(hasRolls&&randomProperties?{randomProperties:true}:{}),enhanced:mode==="enhanced",slots:selected,encounter:primary,compareScenarios:compare.filter(x=>!sameAsPrimary(x)).map(preset),
        ...(demo?{demo}:{profile,inventory:owned})};
      const j=await admit(()=>api<Job>(endpoint,"POST",body),ms=>new Promise<boolean>(resolve=>{
        if(!mounted.current){resolve(false);return;}
        setWaiting(true);
        const finish=(retry:boolean)=>{
          clearTimeout(timer);
          stopWaiting.current=null;
          if(mounted.current)setWaiting(false);
          resolve(retry && mounted.current);
        };
        const timer=setTimeout(()=>finish(true),ms);
        stopWaiting.current=()=>finish(false);
      }));
      if(!j)return;
      setSubmitted({id:j.id,replay:rotationReplay({...body,combatPolicy:undefined})});
      rememberSearch(dungeon && body.locations.includes(dungeon) ? dungeon : "",j.id,selected,heroKey);
      setJob(j); setJobId(j.id);
    } catch(e) {setError((e as Error).message)} finally {setBusy(false)}
  }
  async function resume() {
    setBusy(true); setError("");
    try {
      const j=await api<Job>(endpoint,"POST",{resume:jobId});
      if(job?.slots) rememberSearch(dungeon && job.locations?.includes(dungeon) ? dungeon : "",j.id,job.slots,heroKey);
      setJob(j); setJobId(j.id);
    } catch(e) {
      setError((e as Error).message==="Search unavailable or prices expired" ?
        t("Prices or search settings have changed. Start a new search.","Цены или настройки расчёта изменились. Запустите новый подбор."):(e as Error).message);
    } finally {setBusy(false)}
  }
  async function cancel() {
    setBusy(true);
    try { setJob(await api<Job>(endpoint+"?id="+jobId,"DELETE")); }
    catch(e) {setError((e as Error).message)} finally {setBusy(false)}
  }
  return {
    options, forever, useMain, demo, choose, file, resetImport,
    inventory, storage, confirmedBags, setConfirmedBags,
    changeInventory:(next:string)=>{setInventory(next);setConfirmedBags(false);},
    source, changeSource, locations, setLocations, hasRolls, randomProperties, setRandomProperties,
    faction, house, setHouse, budget, setBudget, invalidBudget, selected, changeSlots, mode, setMode,
    scenario, setScenario, seconds, setSeconds, targets, setTargets, primary, sameAsPrimary, compare, setCompare,
    rotationSpec, character, talents:demo?undefined:actor?.talentsString, combatPolicy, invalidPolicy:!!invalidPolicy, applySetup,
    editorKey:scope+":"+editorVersion, resetEditor:()=>resetEditor(v=>v+1),
    job, submitted, busy, pending:active(job), waiting, stopWaiting:()=>stopWaiting.current?.(), error,
    submit, resume, cancel, open:setJobId, retry:(openCurrent:boolean)=>{setError("");setReload({openCurrent});},
  };
}
