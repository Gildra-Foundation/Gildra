import type { ComponentProps, CSSProperties } from "react";
import { ResilientImage } from "@/components/media/ResilientImage";
import { CatalogGlyph } from "@/components/database/CatalogGlyph";
import styles from "./forever.module.css";

/** A game icon (class, spell, item, profession) with one thin ring. Decor next to its name: alt stays empty. */
export function ForeverIcon({ size = 52, className, alt = "", ...image }: Omit<ComponentProps<typeof ResilientImage>, "alt"> & { size?: number; alt?: string }) {
  return <span className={className ? `${styles.icon} ${className}` : styles.icon} style={{ "--forever-icon": `${size}px` } as CSSProperties}>
    <ResilientImage alt={alt} width={size} height={size} loading="lazy" fallback={<CatalogGlyph symbol="#ic-book" />} {...image} />
  </span>;
}
