"use client";
import { accountCopy } from "./accountCopy";
import { useEffect, useState } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import type { Hero } from "@/lib/arcana/model";
import type { CharacterAuditSnapshot } from "@/lib/wow/characterAudit";
import { foreverCalculatorPath } from "@/lib/forever/talents/links";
import { useArcana, updateAccount } from "@/lib/arcana/store";
import styles from "./dashboard.module.css";

type Build = { name:string; loadout:string };

export function RetailBuilds({hero,snapshot,ru}:{hero:Hero;snapshot?:CharacterAuditSnapshot|null;ru:boolean}) {
  const [saved,setSaved] = useState<Build[]|null>();
  const spec = snapshot?.specialization.slug;
  useEffect(()=>{
    if (!spec) return;
    const controller = new AbortController();
    const scope = new URLSearchParams({character:hero.id,specialization:spec});
    fetch("/api/wow/workspace?"+scope,{cache:"no-store",signal:controller.signal}).then(async r=>{
      if (!r.ok) throw Error();
      const {documents} = await r.json();
      const list = documents.find((d:{kind:string})=>d.kind==="talent-builds")?.payload ?? [];
      if (!controller.signal.aborted) setSaved(list.filter((b:Build)=>typeof b?.name==="string" && typeof b.loadout==="string"));
    }).catch(()=>{if (!controller.signal.aborted) setSaved(null);});
    return ()=>controller.abort();
  },[hero.id,spec]);
  return <>
    <a href={(ru?"/ru":"")+"/wow/characters/"+hero.id+"#talents"}>{accountCopy[ru?"ru":"en"].editBuild} →</a>
    {snapshot===null || saved===null ? <p role="alert">{accountCopy[ru?"ru":"en"].buildsUnavailable}</p> :
      !saved ? <p role="status">{accountCopy[ru?"ru":"en"].loadingBuild}</p> : <>
        <div className={styles.grid}>{[...(snapshot?.activeTalentLoadout?[{name:accountCopy[ru?"ru":"en"].activeBuild,loadout:snapshot.activeTalentLoadout}]:[]),...saved].map((b,i)=>
          <label key={i} className={styles.entry}>{b.name}<textarea readOnly rows={3} value={b.loadout} onFocus={e=>e.target.select()}/></label>
        )}</div>
        {!saved.length && <p>{accountCopy[ru?"ru":"en"].noBuilds}</p>}
      </>}
  </>;
}

export function ForeverBuilds({hero,ru}:{hero:Hero;ru:boolean}) {
  const {account,status}=useArcana();
  const builds = account.builds.filter(b=>b.hero===hero.id);
  return <>
    <a href={foreverCalculatorPath(ru?"ru":"en",hero.className)}>{accountCopy[ru?"ru":"en"].calculator} →</a>
    {!builds.length && <p>{accountCopy[ru?"ru":"en"].saveHint}</p>}
    {builds.map(b=><div className={styles.row} key={b.href}>
      <a href={b.href}>{b.title}</a>
      <AtlasButton disabled={status!=="ready"} onClick={()=>void updateAccount(a=>({...a,builds:a.builds.filter(x=>x!==b)}))}>{accountCopy[ru?"ru":"en"].remove}</AtlasButton>
    </div>)}
  </>;
}
