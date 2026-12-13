import focus from "./portraitFocus.json";
import styles from "./portrait.module.css";

type PortraitProps = { src: string; size: number; shape: "circle" | "square" | "framed" };

// Coordinates are percentages of the source height, including x for wide journal art.
// A square crop preserves the model proportions in all three frame shapes.
export function DungeonPortrait({ src, size, shape }: PortraitProps) {
  const file = src.slice(src.lastIndexOf("/") + 1);
  const [x, y, side, brightness] = focus[file as keyof typeof focus] ?? [50, 50, 100];
  return <span className={styles.window} data-portrait={shape}
    style={shape === "framed" ? undefined : { width: size, height: size }}>
    {/* eslint-disable-next-line @next/next/no-img-element -- Local models retain their intrinsic aspect ratio. */}
    <img src={src} alt="" loading="lazy" style={{
      filter: brightness ? `brightness(${brightness})` : undefined,
      height: `${10000 / side}%`,
      left: `${50 - x * 100 / side}%`,
      top: `${50 - y * 100 / side}%`,
    }} />
  </span>;
}
