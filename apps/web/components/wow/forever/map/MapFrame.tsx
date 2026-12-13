import { useId } from "react";
import styles from "./map.module.css";

/** Mirror one cast corner around the 1020 × 680 aperture. All dimensions are in the frame's viewBox. */
export function MapFrame({ corner }: { corner: string }) {
  const id = useId();
  const metal = `url(#${id}-metal)`;
  const gem = `url(#${id}-gem)`;
  return <div className={styles.artwork} aria-hidden="true">
    <svg viewBox="0 0 1080 760" width="100%" height="100%">
      <defs>
        <linearGradient id={`${id}-metal`} x2="35%" y2="100%">
          <stop stopColor="#fff4d8" /><stop offset=".18" stopColor="var(--metal)" />
          <stop offset=".52" stopColor="var(--metal)" stopOpacity=".4" />
          <stop offset=".76" stopColor="var(--metal)" /><stop offset="1" stopColor="#37271e" />
        </linearGradient>
        <linearGradient id={`${id}-gem`} x2="40%" y2="100%">
          <stop stopColor="white" /><stop offset=".35" stopColor="var(--atlas-accent)" />
          <stop offset="1" stopColor="var(--material-base)" />
        </linearGradient>
        <g id={`${id}-corner`} strokeLinejoin="round">
          <path d={corner} fill="#100f12" stroke="#0a0909" strokeWidth="5" />
          <path d={corner} fill={metal} stroke="var(--metal)" strokeWidth="1.5" />
          <path d={corner} transform="translate(5 5) scale(.63)" fill="var(--material-base)" stroke="#352116" strokeWidth="2" />
          <path d="M5 5 L20 8 L23 23 L8 20 Z" fill={gem} stroke="var(--metal)" strokeWidth="2" />
        </g>
      </defs>
      <rect x="21" y="51" width="1038" height="698" rx="8" fill="none" stroke="#080709" strokeWidth="21" />
      <rect x="21" y="51" width="1038" height="698" rx="8" fill="none" stroke={metal} strokeWidth="17" />
      <rect x="21" y="51" width="1038" height="698" rx="8" fill="none" stroke="var(--material-base)" strokeWidth="11" />
      <rect x="21" y="51" width="1038" height="698" rx="8" fill="none" stroke="var(--material-line)" strokeWidth="2" />
      {[[12,42,1,1],[1068,42,-1,1],[12,758,1,-1],[1068,758,-1,-1]].map(([x,y,a,b]) =>
        <use key={x + "-" + y} href={`#${id}-corner`} transform={`translate(${x} ${y}) scale(${a} ${b})`} />)}
      {[1,-1].map(side => <g key={side} transform={`translate(540 50) scale(${side} 1)`}>
        <path d="M0 -24 L55 -10 L150 1 L59 9 L0 18 Z" fill="#141317" stroke={metal} strokeWidth="3" />
        <path d="M28 -9 L102 1 L32 4 Z" fill={gem} opacity=".82" />
      </g>)}
    </svg>
    <span className={styles.crest} />
  </div>;
}
