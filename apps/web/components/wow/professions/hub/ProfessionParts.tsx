"use client";
import Image from "next/image";
import { useState } from "react";
import { Package } from "lucide-react";
import { copperParts } from "@/lib/wow/auctionBrowser";
import { materialStyles } from "@/components/classic/material/MaterialPlaque";
import { materialIconFrameStyle } from "@/components/classic/material/sectionKits";
import { PROFESSION_KIT } from "./professionKit";
import styles from "./hub.module.css";

const coinNames = {
  en: { gold: "gold", silver: "silver", copper: "copper" },
  ru: { gold: "золота", silver: "серебра", copper: "меди" },
} as const;

/** Item icon inside the kit's painted frame; a missing icon becomes a quiet crate. */
export function ProfessionIcon({ url, size = 40 }: { url: string | null; size?: number }) {
  const [failed, setFailed] = useState<string | null>(null);
  return <span className={materialStyles.iconFrame} style={materialIconFrameStyle(PROFESSION_KIT, size)} aria-hidden="true">
    {url && failed !== url ? <Image src={url} alt="" width={size} height={size} unoptimized loading="lazy" onError={() => setFailed(url)} /> : <Package size={Math.round(size / 2)} />}
  </span>;
}

/** Gold, silver and copper with the game's coin icons. */
export function ProfessionMoney({ value, lang }: { value: number | null; lang: "ru" | "en" }) {
  if (value === null) return <span>—</span>;
  const names = coinNames[lang], parts = copperParts(value);
  const coins = [["gold", parts.gold, names.gold], ["silver", parts.silver, names.silver], ["copper", parts.copper, names.copper]] as const;
  return <span className={styles.money} aria-label={`${parts.gold} ${names.gold}, ${parts.silver} ${names.silver}, ${parts.copper} ${names.copper}`}>
    {coins.filter(([coin, count]) => count > 0 || (coin === "copper" && value < 1)).map(([coin, count]) => <span key={coin} className={styles.coin} aria-hidden="true">
      {count.toLocaleString(lang)}<Image src={`/assets/wow/ui-textures/auction/${coin}.png`} width={13} height={13} alt="" unoptimized />
    </span>)}
  </span>;
}
