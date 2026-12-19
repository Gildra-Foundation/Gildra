import { accountCopy } from "./accountCopy";
import s from "./skeleton.module.css";

export function Skeleton({ru,variant="page"}:{ru:boolean;variant?:"page"|"gear"|"list"|"roster"}) {
  return <div className={s.shell} data-layout={variant} role="status" aria-busy="true" aria-label={accountCopy[ru?"ru":"en"].loading}>
    {variant==="page" && <>
      <div className={s.top}><i/><i/></div>
      <div className={s.hero}><i/><div><i/><i/></div></div>
      <div className={s.nav}>{Array.from({length:9},(_,i)=><i key={i}/>)}</div>
    </>}
    {variant==="roster" && <div className={s.filters}><i/><i/><i/></div>}
    <div className={s.body}>{[0,1].map(n=><div key={n}>
      {Array.from({length:variant==="gear"?7:4},(_,i)=><i key={i}/>)}
    </div>)}</div>
    {variant==="page" && <div className={s.art}><i/><i/><i/></div>}
  </div>;
}
