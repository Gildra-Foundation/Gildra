import type { ReactNode } from "react";
import styles from "./dungeonIcon.module.css";

export function DungeonIconFrame({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  return <span className={styles.frame} data-dungeon-icon={compact ? "portrait" : "ability"}>
    {children}
  </span>;
}

export function AbilityIcon({ src, title }: { src: string; title?: string }) {
  return <DungeonIconFrame>
    {/* eslint-disable-next-line @next/next/no-img-element -- Local game icons inside the dungeon's painted aperture. */}
    <img src={src} title={title} alt="" width={34} height={34} loading="lazy" />
  </DungeonIconFrame>;
}
