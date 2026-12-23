import { Star } from "lucide-react";
import clsx from "clsx";
import styles from "./AtlasStars.module.css";

/** Stars of a run or a rating, beside its name or in a table. */
export function AtlasStars({ value, max = 3, label, size = 16, className }: {
  /** Stars earned; halves are drawn. */
  value: number;
  /** Stars in all. */
  max?: number;
  /** The number in words: "2 of 3 stars". */
  label: string;
  /** Size of one star in pixels. */
  size?: number;
  className?: string;
}) {
  const row = Array.from({ length: max }, (_, index) => <Star key={index} size={size} strokeWidth={1.75} />);
  return (
    <span className={clsx(styles.stars, className)} role="img" aria-label={label}>
      <span>{row}</span>
      <span className={styles.lit} style={{ clipPath: `inset(0 ${(100 - (Math.max(0, Math.min(max, value)) / max) * 100).toFixed(1)}% 0 0)` }}>{row}</span>
    </span>
  );
}
