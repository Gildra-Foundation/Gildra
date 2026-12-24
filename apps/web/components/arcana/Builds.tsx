"use client";
import { accountCopy } from "./accountCopy";
import { lazy, Suspense } from "react";
import type { Hero } from "@/lib/arcana/model";
import { useRequest } from "@/lib/client/useRequest";
import type { CharacterAuditSnapshot } from "@/lib/wow/characterAudit";
import { Skeleton } from "./Skeleton";
import styles from "./dashboard.module.css";

type Build = { name:string; loadout:string };
type Workspace = { documents?:{ kind:string; payload:unknown }[] };

export function RetailBuilds({hero,snapshot,ru}:{hero:Hero;snapshot?:CharacterAuditSnapshot|null;ru:boolean}) {
  const copy = accountCopy[ru?"ru":"en"];
  const spec = snapshot?.specialization.slug;
  const {data,error} = useRequest<Workspace>(spec ? "/api/wow/workspace?"+new URLSearchParams({character:hero.id,specialization:spec}) : null,{cache:"no-store"});
  const list = data && (data.documents?.find(d=>d.kind==="talent-builds")?.payload ?? []);
  const saved = Array.isArray(list) ? (list as Build[]).filter(b=>typeof b?.name==="string" && typeof b.loadout==="string") : undefined;
  return <>
    <a href={(ru?"/ru":"")+"/wow/characters/"+hero.id+"#talents"}>{copy.editBuild} →</a>
    {snapshot===null || error || (data && !saved) ? <p role="alert">{copy.buildsUnavailable}</p> :
      !saved ? <p role="status">{copy.loadingBuild}</p> : <>
        <div className={styles.grid}>{[...(snapshot?.activeTalentLoadout?[{name:copy.activeBuild,loadout:snapshot.activeTalentLoadout}]:[]),...saved].map((b,i)=>
          <label key={i} className={styles.entry}>{b.name}<textarea readOnly rows={3} value={b.loadout} onFocus={e=>e.target.select()}/></label>
        )}</div>
        {!saved.length && <p>{copy.noBuilds}</p>}
      </>}
  </>;
}

const TalentEditor = lazy(() => import("./ForeverTalents"));

export function ForeverBuilds({hero,ru}:{hero:Hero;ru:boolean}) {
  return <Suspense fallback={<Skeleton variant="gear" ru={ru} />}>
    <TalentEditor hero={hero} ru={ru} />
  </Suspense>;
}
