"use client";
import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { Package } from "lucide-react";
import { itemQualityColors } from "@/lib/atlas/dataPalette";
import { professionsCopy } from "./professionsCopy";
import styles from "./professions.module.css";

export const qualityStyle = (quality: number | null | undefined) => {
  const palette = itemQualityColors[quality as keyof typeof itemQualityColors];
  return palette ? { "--profession-quality": palette.frame, "--profession-quality-text": palette.text } as CSSProperties : undefined;
};

/** From one gold up the copper only adds noise. */
export const tidy = (copper: number) => copper < 10_000 ? Math.round(copper) : Math.round(copper / 100) * 100;

/** Item icon edged in the item's quality; a missing icon becomes a quiet crate. */
export function ProfessionIcon({ url, size = 28 }: { url: string | null; size?: number }) {
  const [failed, setFailed] = useState<string | null>(null);
  return <span className={styles.icon} style={{ inlineSize: size, blockSize: size }} aria-hidden="true">
    {url && failed !== url ? <Image src={url} alt="" width={size} height={size} unoptimized loading="lazy" onError={() => setFailed(url)} /> : <Package size={Math.round(size / 2)} />}
  </span>;
}

/** Crafting-quality rank as the game draws it: small gems. */
export function ProfessionRank({ rank, lang }: { rank: number | null; lang: "ru" | "en" }) {
  if (!rank) return null;
  return <span className={styles.rank} data-rank={rank} role="img" aria-label={`${professionsCopy[lang].rank} ${rank}`}>
    {Array.from({ length: rank }, (_, index) => <svg key={index} viewBox="0 0 10 10" width="9" height="9" aria-hidden="true"><path d="M5 0 10 5 5 10 0 5Z" /></svg>)}
  </span>;
}

export function ProfessionItemLabel({ name, icon, quality, rank, lang, size = 28 }: { name: string | null; icon: string | null; quality: number | null; rank: number | null; lang: "ru" | "en"; size?: number }) {
  return <span className={styles.itemLabel} style={qualityStyle(quality)}>
    <ProfessionIcon url={icon} size={size} />
    <span>{name ?? "—"}{rank ? "\u00a0" : null}<ProfessionRank rank={rank} lang={lang} /></span>
  </span>;
}
