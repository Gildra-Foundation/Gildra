import type { InstanceMap } from "../InstanceMaps";
import styles from "../../shared/dungeons/foreverMap/map.module.css";

export function RouteLines({ map, patrol }: { map: InstanceMap; patrol?: string }) {
  return <svg aria-hidden="true" className={styles.path} viewBox={`0 0 ${map.width} ${map.height}`}>
    {map.lines?.map((points, j) => <g key={j}>
      <polyline points={points} vectorEffect="non-scaling-stroke" />
      <polyline points={points} vectorEffect="non-scaling-stroke" />
    </g>)}
    {patrol && <g data-patrol="" transform={`scale(${map.width / 100} ${map.height / 100})`}>
      <polyline points={patrol} vectorEffect="non-scaling-stroke" />
      <polyline points={patrol} vectorEffect="non-scaling-stroke" />
    </g>}
  </svg>;
}
