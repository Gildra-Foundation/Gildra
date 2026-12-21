import Image from "next/image";
import clsx from "clsx";
import styles from "./AtlasMoney.module.css";

const words = {
  en: { gold: "gold", silver: "silver", copper: "copper", about: "about" },
  ru: { gold: "золота", silver: "серебра", copper: "меди", about: "около" },
} as const;

/** A price in copper as the game writes it: gold, silver, copper with their coins; zero coins are left out. */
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
  const whole = Math.max(0, Math.ceil(value));
  const parts = [["gold", Math.floor(whole / 10_000)], ["silver", Math.floor(whole / 100) % 100], ["copper", whole % 100]] as const;
  const average = !Number.isInteger(value);
  return (
    <span className={clsx(styles.money, className)} data-money role="img" aria-label={`${average ? `${t.about} ` : ""}${parts.map(([coin, count]) => `${count} ${t[coin]}`).join(", ")}`}>
      {average ? <span aria-hidden="true">≈</span> : null}
      {parts.filter(([coin, count]) => count > 0 || (coin === "copper" && whole === 0)).map(([coin, count]) => (
        <span key={coin} className={styles.coin} data-coin aria-hidden="true">
          {count.toLocaleString(locale)}<Image src={`${coins}/${coin}.png`} width={13} height={13} alt="" unoptimized />
        </span>
      ))}
    </span>
  );
}
