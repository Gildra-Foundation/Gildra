import { nextReset, regions, type Region } from "../../components/wow/forever/raids/resets.ts";
import type { Hero } from "./model";

export type Week = {
  reset: number;
  runs: number;
  vault: boolean;
  kills: string[];
};
export type RecordBook = {
  pinned?: boolean;
  history?: Snapshot[];
  region?: Region;
  target?: number;
  weeks?: Week[];
};
export type Journal = Record<string,RecordBook>;

export function regionOf(hero: Hero, book: RecordBook): Region {
  const id = hero.id.split("--")[0].toUpperCase();
  return Object.hasOwn(regions,id) ? id as Region : book.region ?? "EU";
}
export function weekOf(hero:Hero, book:RecordBook, now:number): Week {
  const reset = nextReset(now, regionOf(hero,book));
  return book.weeks?.find(w=>w.reset===reset) ?? {reset,runs:0,vault:false,kills:[]};
}
export function editWeek(book:RecordBook, week:Week, patch:Partial<Omit<Week,"reset">>):RecordBook {
  const weeks = [{...week,...patch},...(book.weeks??[]).filter(w=>w.reset!==week.reset)];
  return {...book,weeks:weeks.sort((a,b)=>b.reset-a.reset).slice(0,26)};
}
export function toggleKill(book:RecordBook, week:Week, key:string) {
  const kills = week.kills.includes(key) ? week.kills.filter(k=>k!==key) : [...week.kills,key];
  return editWeek(book,week,{kills});
}
export function parseJournal(raw:unknown):Journal {
  if (!raw || typeof raw!=="object" || Array.isArray(raw)) throw Error("invalid");
  const journal = raw as Journal;
  const count = (n:number)=>Number.isInteger(n) && n>=0 && n<=999;
  for (const [id,b] of Object.entries(journal)) {
    if (!/^(?:forever-|(?:eu|us|kr|tw)--)/.test(id) || !b || typeof b!=="object" ||
        (b.history!==undefined && (!Array.isArray(b.history)||b.history.length>24||!b.history.every(validSnapshot))) ||
        (b.pinned!==undefined && typeof b.pinned!=="boolean") ||
        (b.region!==undefined && !Object.hasOwn(regions,b.region)) ||
        (b.target!==undefined && (!count(b.target)||!b.target)) ||
        (b.weeks!==undefined && (!Array.isArray(b.weeks)||b.weeks.some(w=>!w ||
          !Number.isSafeInteger(w.reset)||w.reset<=0||w.reset>8640000000000000||!count(w.runs)||
          typeof w.vault!=="boolean"||!Array.isArray(w.kills)||w.kills.some(k=>typeof k!=="string"))))) throw Error("invalid");
  }
  return journal;
}

export type Stats = {
  level:number;
  ilvl:number;
  rating:number;
  gear:number[];
  build:number;
};
export type Snapshot = Stats & {at:number};

export function validSnapshot(s:Snapshot) {
  return s && Number.isSafeInteger(s.at) && s.at>0 && s.at<=8640000000000000 &&
    [s.level,s.ilvl,s.rating,s.build].every(Number.isFinite) &&
    Array.isArray(s.gear) && s.gear.length<=17 && s.gear.every(Number.isSafeInteger);
}

export function recordChange(history:Snapshot[], stats:Stats, at:number) {
  const last = history[0];
  if (last && last.level===stats.level && last.ilvl===stats.ilvl &&
      last.rating===stats.rating && last.build===stats.build &&
      last.gear.length===stats.gear.length && last.gear.every((id,i)=>stats.gear[i]===id)) return history;
  return [{...stats,at},...history].slice(0,24);
}
