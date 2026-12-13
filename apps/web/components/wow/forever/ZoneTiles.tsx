"use client";
import { useState } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import styles from "./run.module.css";

// Remount the whole grid on retry so a missing tile cannot shift a marker.
export function ZoneTiles({ base, ru }: { base: string; ru: boolean }) {
  const [failed, fail] = useState(false);
  if (failed) return <div className={styles.tileError} role="status">
    {ru ? "Карта недоступна" : "Map unavailable"}
    <AtlasButton size="sm" onClick={() => fail(false)}>{ru ? "Повторить" : "Retry"}</AtlasButton>
  </div>;
  return Array.from({ length: 12 }, (_, i) =>
    // eslint-disable-next-line @next/next/no-img-element -- The game map is a fixed grid of local tiles.
    <img alt="" key={i} decoding="async" onError={() => fail(true)} src={`${base}/${i % 4}_${Math.floor(i / 4)}.webp`} />);
}
