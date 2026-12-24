"use client";
// Client components so that a page sends an icon's address: with its stand-in drawing, a hundred and
// twenty icons of a dungeon weighed a quarter of the page.
import { ShoppingBag, Skull, Sparkles } from "lucide-react";
import { ResilientImage } from "@/components/media/ResilientImage";
import styles from "./dungeonPage.module.css";

export function SpellIcon({ src, size = 32, item = false }: { src?: string; size?: number; item?: boolean }) {
  const Fallback = item ? ShoppingBag : Sparkles;
  return <ResilientImage className={styles.icon} src={src} alt="" width={size} height={size} loading="lazy" fallback={<Fallback className={styles.icon} size={size} aria-hidden="true" />} />;
}

/** Keep an enemy marker when a portrait is unavailable. */
export function UnitPortrait({ src, name, size = 40 }: { src?: string; name: string; size?: number }) {
  return <ResilientImage className={styles.portrait} src={src} alt="" width={size} height={size} loading="lazy"
    fallback={<span className={styles.portrait} style={{ width: size, height: size }} aria-hidden="true" title={name}><Skull size={size * 0.65} /></span>} />;
}
