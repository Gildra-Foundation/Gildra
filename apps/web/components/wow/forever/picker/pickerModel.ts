import {checkForeverResult} from "@/lib/wow/gear/recommendation";
import {parseAuctionGearEncounter} from "@/lib/wow/auctionGearScenarios";
import {parseCombatPolicy,type CombatPolicy} from "@/lib/wow/gear/combatPolicy";
import {rotationSwap} from "@/lib/wow/gear/rotationSwaps";
import type {Snapshot} from "@/lib/wow/gear/comparison";
import {comparisonCopy} from "@/lib/wow/gear/comparisonCopy";
import {comparisonEngine,effectNotice,regenScope} from "@/lib/wow/gear/foreverEffects";
import type {FrequencyBook} from "@/lib/wow/gear/dropFrequency";
import {foreverEndpoint as endpoint} from "@/lib/wow/gear/characterCalibration";
import {foreverWireSlots} from "@/lib/wow/gear/slots";
import {QueueFull} from "@/lib/wow/gear/admit";
import type {ForeverRecord} from "@/lib/forever/database/contract";
import type {Lang} from "@/lib/i18n-paths";
import type {CrossResult,ReplayGoals} from "../../shared/combat/CombatComparison";
import {dropBossName} from "../dropBossNames";
import {foreverPickerCopy} from "../foreverPickerCopy";
import {instanceName} from "../instanceLocalization";

export const names: Record<string, [string,string]> = {
  "druid-balance":["Balance druid","Друид, баланс"], "hunter-marksmanship":["Marksmanship hunter","Охотник, стрельба"],
  "mage-fire":["Fire mage","Маг, огонь"], "paladin-retribution":["Retribution paladin","Паладин, воздаяние"],
  "priest-shadow":["Shadow priest","Жрец, тьма"], "rogue-combat":["Combat rogue","Разбойник, бой"],
  "shaman-elemental":["Elemental shaman","Шаман, стихии"], "warlock-destruction":["Destruction warlock","Чернокнижник, разрушение"],
  "warrior-fury":["Fury warrior","Воин, неистовство"],
  "warrior-fury-orc-control":["Orc fury warrior","Воин-орк, неистовство"],
};
const rawStatRu: Record<string,string> = {
  Strength:"Сила",Agility:"Ловкость",Stamina:"Выносливость",Intellect:"Интеллект",HealingPower:"Сила исцеления",
  SpellDamage:"Урон заклинаний",ArcaneDamage:"Урон тайной магией",FireDamage:"Урон от огня",FrostDamage:"Урон от льда",
  HolyDamage:"Урон от светлой магии",NatureDamage:"Урон от сил природы",ShadowDamage:"Урон от тёмной магии",
  SpellPiercing:"Проникающая способность заклинаний",Spirit:"Дух",AttackPower:"Сила атаки",RangedAttackPower:"Сила атаки дальнего боя",
  FeralAttackPower:"Сила атаки в зверином облике",HitRating:"Рейтинг меткости",CritRating:"Рейтинг критического удара",
  HasteRating:"Рейтинг скорости",ArmorPenetration:"Пробивание брони",ExpertiseRating:"Рейтинг мастерства",DefenseRating:"Рейтинг защиты",
  BlockRating:"Рейтинг блока",BlockValue:"Величина блока",DodgeRating:"Рейтинг уклонения",ParryRating:"Рейтинг парирования",
  Armor:"Броня",BonusArmor:"Дополнительная броня",Health:"Здоровье",Mana:"Мана",MP5:"Мана за 5 секунд",
  ArcaneResistance:"Сопротивление тайной магии",FireResistance:"Сопротивление огню",FrostResistance:"Сопротивление льду",
  NatureResistance:"Сопротивление силам природы",ShadowResistance:"Сопротивление тёмной магии",PhysicalDamage:"Физический урон",
  ArmorNoMods:"Броня без модификаторов",
};
const pickerFormats: Record<Lang, Intl.NumberFormat[]> = { en: [], ru: [] };
export function pickerNumber(lang: Lang, value: number, digits = 2) {
  const formatter = pickerFormats[lang][digits] ??= new Intl.NumberFormat(lang, { maximumFractionDigits: digits });
  return formatter.format(value);
}

export function statName(field:string,lang:Lang) {
  const copy=foreverPickerCopy[lang];
  if(field==="MainHand") return copy.mainHand;
  if(field==="OffHand") return copy.offHand;
  if(field==="Ranged") return copy.ranged;
  const name=field.replace(/^Stat/,"");
  return lang==="ru" && rawStatRu[name] ? rawStatRu[name] : name.replace(/([a-z])([A-Z])/g,"$1 $2");
}

export const slots: readonly string[] = foreverWireSlots;
// Decorative slot symbols, independent of the selected character's inventory.
export const slotIcons = [
  "helmet_01.png","jewelry_necklace_01.png","shoulder_01.png","misc_cape_01.png","chest_chain_04.png",
  "bracer_02.png","gauntlets_06.png","belt_03.png","pants_03.png","boots_01.png",
  "jewelry_ring_08.png","jewelry_ring_09.png","misc_monsterscales_15.png","misc_monsterscales_15.png",
  "sword_13.png","shield_1h_raidbarrowc60_d_01.jpg","bow_1h_raidbarrowc60_d_01.jpg",
] as const satisfies readonly string[] & { length: typeof foreverWireSlots.length };
export function foreverSlotLabel(slot:string,ru:boolean) {
  return ru?slotRu[slots.indexOf(slot)]??slot:slot.replace(/([a-z])([A-Z0-9])/g,"$1 $2");
}
const slotRu = ["Голова","Шея","Плечи","Спина","Грудь","Запястья","Кисти рук","Пояс","Ноги","Ступни","Кольцо 1","Кольцо 2","Аксессуар 1","Аксессуар 2","Правая рука","Левая рука","Дальний бой"];
type Location = {id:string;name:string;kind:"dungeon"|"raid";count:number;randomCount?:number};
export type Options = { saved?:Saved[];signedIn?:boolean;locations?:Location[]; houses: {id:number; faction:number; name:string}[]; profiles: {id:string; faction:number}[]; latest?: string };
export const encounters = {
  "single-target": { en:"Single target", ru:"Одна цель", seconds:120, targets:1 },
  aoe: { en:"Multiple targets", ru:"Несколько целей", seconds:60, targets:5 },
  execute: { en:"Execute phase", ru:"Фаза добивания", seconds:90, targets:1 },
};
export type Scenario = keyof typeof encounters;
export type Encounter = {scenario:Scenario; fightLengthSeconds:number; targets:number};
export const scenarios = Object.keys(encounters) as Scenario[];
export const preset = (scenario:Scenario):Encounter=>({scenario,fightLengthSeconds:encounters[scenario].seconds,targets:encounters[scenario].targets});
export const encounterName = (e:Encounter,lang:Lang) => encounters[e.scenario][lang]+" · "+e.fightLengthSeconds+" "+foreverPickerCopy[lang].secondsShort+
  (e.scenario==="aoe"?" × "+e.targets:"");
export type Damage = {dps:number;gain:number};
type Comparison = Encounter & {baselineDps:number;bestDps:Damage;bestValue?:Damage};
export type WornItem={id?:number;randomSuffix?:number;enchant?:number};
export type Winner = { missingSummons?:("eskhandar"|"whelpling")[]; dps:number; gain:number; gainPerGold:number|null; gainStandardError:number; copper:number;
  purchases:{name:string;id:number;quantity:number;copper:number}[]; changes:{slot:string;name:string|null;oldName?:string;enchantName?:string;
    item?:WornItem;oldItem?:WornItem;acquisition?:string;sources?:{location:string;zone:string;boss:string;npcId:number|null;encounterId?:number;evidence:string}[]}[] };
type Weight = {stat:string;step:number;dpsPerUnit:number;standardError:number};
type SetThreshold = { name:string; id:number; count:number };
export type SetEffect = {unavailable:true}|{unavailable?:false; gained:SetThreshold[]; lost:SetThreshold[];
  gain:number; standardError:number; withoutGain:number; iterations:number};
export type NativeCheck = {unsupported:true;unavailable?:boolean}|{unsupported?:false;noIncomingMelee?:boolean;targetType?:1|2|3|4|6|8;bonusActive?:boolean;baseline:number;dps:number;gain:number;standardError:number;iterations:number;duration:number;preset:string;revision:string};
export type Job = {comparisonKey?:string;rotationEncounter?:Encounter|{scenario:"profile";fightLengthSeconds:number;targets:number};combatPolicy?:CombatPolicy;baselineSE?:number;locations?:string[];randomProperties?:boolean;waitSeconds?:number;setEffects?:Partial<Record<"bestDps"|"bestValue",SetEffect>>;observedRates?:FrequencyBook;manualBags?:boolean;bankImport?:boolean;inventoryCount?:number;inventorySkipped?:number; engineRevision?:string;effectRevision?:string;scenarioKey?:string;baselineDps?:number;profileKey?:string;native?:NativeCheck;nativeValue?:NativeCheck;records?:Record<number,ForeverRecord|null>; source?:string; slots?:number[]; id:string; state:string; stage?:string; reason?:string; ahead:number; mode?:string; bestDps?:Winner|null; bestValue?:Winner|null;
  marketUpdated?:string; scored?:number; visited?:number; previewCount?:number; domainSize?:string; domainExhausted?:boolean;
  quickComparison?:{ bestDps:Winner; bestValue:Winner|null; scored:number };
  primary?:Encounter; comparisons?:Comparison[]; comparisonCount?:number; canResume?:boolean; expiresAt?:number;
  roundIterations?:number; roundTotal?:number; roundDone?:number; cut32?:number; cut100?:number;
  simulationFights?:number; cacheHits?:number; enhanced?:boolean; commodityUpdated?:string;
  weights?:Weight[]; weaponWeights?:Weight[]; weightsDone?:number; weightsTotal?:number; marketCounts?:Record<string,number>; house?:number; budgetCopper?:number };
export const active = (j: Job|null) => j?.state === "running" || j?.state === "queued";

export async function api<T>(url: string, method = "GET", data?: unknown): Promise<T> {
  const res = await fetch(url, { method, cache:"no-store", ...(data === undefined ? {} : {
    headers:{"Content-Type":"application/json"}, body:JSON.stringify(data) }) });
  const result = await res.json();
  if (res.status===429 && result.error==="Search queue is full") throw new QueueFull(result.error);
  if (!res.ok) throw new Error(result.error ?? String(res.status));
  return result;
}

// Jobs may belong to a different character. Copy only an explicit, compatible
// policy and preset, never the previous character, equipment or imported JSON.
export function previousSetup(job:Job|null) {
  const encounter=job?.rotationEncounter;
  if(!job?.combatPolicy||job.state!=="done"||!encounter)return;
  try {
    const combatPolicy=parseCombatPolicy(job.combatPolicy,"forever");
    if(encounter.scenario==="profile")return {combatPolicy,encounter:undefined};
    return {combatPolicy,encounter:parseAuctionGearEncounter(encounter)};
  } catch {return;}
}

export function comparisonGear(winner:Winner){
  return {
      dps:winner.dps,cost:winner.copper,gainSE:winner.gainStandardError,
      changes:winner.changes.map(c=>rotationSwap(c.slot,[c.name??"—",c.enchantName,c.item?.randomSuffix].filter(Boolean).join(" · "),
        c.item?.id??c.name,c.item?.randomSuffix,c.item?.enchant??c.enchantName))
  };
}

// Keep the original export in this mounted picker only. The worker clears it on completion.
export function rotationReplay(input:object){
  return async (ids:[string,string],goals:ReplayGoals)=>{
    const compareRotations=ids.map((id,i)=>goals[i]==="bestValue"?{id,goal:goals[i]}:id);
    type ReplayJob=Job & CrossResult;
    let task=await api<ReplayJob>(endpoint,"POST",{...input,compareRotations});
    const deadline=Date.now()+10*60*1000;
    while(active(task)&&Date.now()<deadline){
      await new Promise(resolve=>setTimeout(resolve,1500));
      task=await api<ReplayJob>(endpoint+"?id="+task.id);
    }
    if(task.state!=="done"||task.rows?.length!==2)throw new Error("Replay unavailable");
    return task;
  };
}

export type Saved=Pick<Job,"id"|"manualBags"|"bankImport"|"engineRevision"|"effectRevision"|"scenarioKey"|"baselineDps"|"profileKey"|"bestDps"|"marketUpdated"|"slots"|"budgetCopper">&{label:string;created:number};
export function snapshot(job:Saved,ru:boolean):Snapshot|undefined {
  const lang=ru?"ru":"en";
  const best=job.bestDps;
  if (!best||!job.engineRevision||!job.profileKey||!job.scenarioKey||!job.baselineDps)return;
  try {
    if (best.changes.length&&!checkForeverResult(best,job.slots??[],job.budgetCopper??0))return;
  } catch {return;}
  return {edition:"forever",engine:comparisonEngine(job.engineRevision,job.effectRevision),scenario:job.scenarioKey,profile:job.profileKey,
    baseline:job.baselineDps,dps:best.dps,cost:best.copper,asOf:job.marketUpdated??new Date(job.created*1000).toISOString(),
    changes:best.changes.map(c=>{
      const notice=effectNotice(job.engineRevision,c,job.effectRevision,foreverPickerCopy[lang]);
      return {name:[c.name,c.enchantName,notice?.text,regenScope(job.engineRevision,c)&&foreverPickerCopy[lang].regen].filter(Boolean).join(" · ")||"—",slot:c.slot,
      variant:JSON.stringify(c.item),source:c.sources?.map(r=>instanceName(r.zone,lang)+" · "+dropBossName(r,lang)+(c.item?.randomSuffix?" · "+foreverPickerCopy[lang].randomProperty:"")).join(" / ")||
        (c.acquisition==="owned"?comparisonCopy[lang].owned:c.acquisition==="market"?best.purchases.filter(p=>p.name===c.name).map(p=>"#"+p.id).join(", "):"—")};})};
}
