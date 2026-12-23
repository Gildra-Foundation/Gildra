import Image from "next/image";
import clsx from "clsx";
import { moneyParts } from "./format";
import styles from "./AtlasMoney.module.css";

const words = {
  en: { gold: "gold", silver: "silver", copper: "copper", about: "about" },
  ru: { gold: "золота", silver: "серебра", copper: "меди", about: "около" },
} as const;

/** A price as the game writes it: gold, silver and copper with their coins, read out in words. */
export function AtlasMoney({ value, locale, coins = "/assets/wow/ui-textures/auction", className }: {
  /** Copper; a fraction is an average and reads "≈"; null is an unknown price. */
  value: number | null;
  locale: "en" | "ru";
  /** Folder with gold.png, silver.png and copper.png. */
  coins?: string;
  className?: string;
}) {
  if (value === null) return <span className={className}>—</span>;
  const t = words[locale];
  const { gold, silver, copper } = moneyParts(value);
  const parts = [["gold", gold], ["silver", silver], ["copper", copper]] as const;
  const free = !gold && !silver && !copper;
  const average = !Number.isInteger(value);
  return (
    <span className={clsx(styles.money, className)} data-money role="img" aria-label={`${average ? `${t.about} ` : ""}${parts.map(([coin, count]) => `${count} ${t[coin]}`).join(", ")}`}>
      {average ? <span aria-hidden="true">≈</span> : null}
      {parts.filter(([coin, count]) => count > 0 || (coin === "copper" && free)).map(([coin, count]) => (
        <span key={coin} className={styles.coin} data-coin aria-hidden="true">
          {count.toLocaleString(locale)}<Image src={`${coins}/${coin}.png`} width={13} height={13} alt="" unoptimized />
        </span>
      ))}
    </span>
  );
}
