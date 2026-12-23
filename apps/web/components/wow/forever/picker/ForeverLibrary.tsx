import {useState} from "react";
import {AtlasButton} from "@gildra/atlas-ui/AtlasButton";
import {AtlasCheckbox,AtlasInput} from "@gildra/atlas-ui/AtlasField";
import {foreverEndpoint as endpoint} from "@/lib/wow/gear/characterCalibration";
import {comparisonCopy} from "@/lib/wow/gear/comparisonCopy";
import {effectScope,regenScope} from "@/lib/wow/gear/foreverEffects";
import {GearComparison} from "../../shared/GearComparison";
import {foreverPickerCopy} from "../foreverPickerCopy";
import {active,api,snapshot,type Job,type Saved} from "./pickerModel";
import styles from "../foreverPicker.module.css";

/** The searches the player kept, and two of them side by side. */
export function ForeverLibrary({initial,job,ru,open}:{initial:Saved[];job:Job|null;ru:boolean;open:(id:string)=>void}) {
  const copy=foreverPickerCopy[ru?"ru":"en"],words=comparisonCopy[ru?"ru":"en"];
  const [rows,setRows]=useState(initial),[name,setName]=useState(""),[busy,setBusy]=useState(false);
  const [chosen,setChosen]=useState<string[]>([]),[failed,setFailed]=useState(false);
  const [a,b]=chosen.map(id=>rows.find(x=>x.id===id));
  const left=a&&snapshot(a,ru),right=b&&snapshot(b,ru);
  async function change(savedId:string,label:string|null) {
    setBusy(true);setFailed(false);
    try {
      const result=await api<{saved:Saved[]}>(endpoint,"POST",{savedId,label});
      setRows(result.saved);setChosen(old=>old.filter(id=>result.saved.some(x=>x.id===id)));setName("");
    } catch {setFailed(true);} finally {setBusy(false);}
  }
  return <details className={styles.weights} data-forever-library>
    <summary>{words.saved} · {rows.length} / 6</summary>
    <p>{words.retention}</p>
    {job?.state==="done"&&rows.length<6&&!rows.some(x=>x.id===job.id)&&<>
      <AtlasInput aria-label={words.name} maxLength={48} value={name} onChange={e=>setName(e.target.value)}/>
      <AtlasButton disabled={busy||!name.trim()} onClick={()=>void change(job.id,name)}>{words.save}</AtlasButton></>}
    {rows.map(x=><div key={x.id} className={styles.saved}>
      <div className={styles.savedName}>
        <AtlasButton variant="ghost" disabled={busy||active(job)} onClick={()=>open(x.id)}>{x.label}</AtlasButton>
        {(x.bestDps?.missingSummons?.length||x.bestDps?.changes.some(c=>effectScope(x.engineRevision,c,x.effectRevision)))&&
          <small className={styles.note} data-saved-effects>{copy.effects.saved}</small>}
        {x.bestDps?.changes.some(c=>regenScope(x.engineRevision,c))&&
          <small className={styles.note} data-saved-regen>{copy.regen}</small>}
      </div>
      {x.bankImport&&<span>{copy.bankResult}</span>}
      {x.manualBags&&<span>{copy.manualSaved}</span>}
      {!!snapshot(x,ru)&&<AtlasCheckbox id={"fa-saved-"+x.id} label={words.compare} checked={chosen.includes(x.id)}
        disabled={!chosen.includes(x.id)&&chosen.length===2} onCheckedChange={on=>setChosen(old=>on?[...old,x.id]:old.filter(id=>id!==x.id))}/>}
      <AtlasButton variant="ghost" disabled={busy} onClick={()=>void change(x.id,null)}>{words.remove}</AtlasButton>
    </div>)}
    {left&&right&&a&&b&&<GearComparison left={{label:a.label,snapshot:left}} right={{label:b.label,snapshot:right}} ru={ru}/>}
    {failed&&<p role="alert">{words.failed}</p>}
  </details>;
}
