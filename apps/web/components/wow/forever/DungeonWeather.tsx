import type { CSSProperties } from "react";
import styles from "./dungeonWeather.module.css";

const motes = Array.from({ length: 24 }, (_, i) => ({
  left: `${(i * 37.7 + 4) % 100}%`,
  "--start": `${(i * 59.4 + 8) % 100}%`,
  "--phase": (i * 0.37) % 1,
  "--size": `${2 + i % 4}px`,
} as CSSProperties));

export function DungeonWeather({ kind }: { kind: string }) {
  return <div className={styles.weather} data-weather={kind}>
    {motes.map((style, index) => <i key={index} style={style} />)}
  </div>;
}
