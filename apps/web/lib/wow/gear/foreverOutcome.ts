import { foreverOutcomeCopy } from "./foreverOutcomeCopy.ts";

type Outcome={slots?:readonly number[];mode?:string;domainSize?:string;source?:string;scored?:number;domainExhausted?:boolean;budgetCopper?:number};
export function foreverEmpty(job:Outcome,lang:"en"|"ru") {
  const copy = foreverOutcomeCopy[lang];
  if (job.domainSize==="1") {
    if(job.source==="loot") return copy.loot;
    if(job.budgetCopper===0) return copy.zero;
    return copy.budget;
  }
  if(job.mode==="quick"&&!job.domainExhausted) {
    if((job.slots?.length ?? 0)<2) return copy.full;
    return copy.narrow;
  }
  if((job.scored??0)<=1) return copy.current;
  return copy.noGain;
}
