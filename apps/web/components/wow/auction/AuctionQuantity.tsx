"use client";
import { useState } from "react";
import clsx from "clsx";
import { parseQuantity, COMPARE_QUANTITY_PRESETS } from "@/lib/wow/auctionMarketCompare";
import { auctionCopy } from "./auctionCopy";
import styles from "./auction.module.css";

/** Units to buy: common amounts in one tap, any other amount typed. Shared by the comparison and the item. */
export function AuctionQuantity({ id, value, onChange, lang, className }: {
  id: string; value: number; onChange: (value: number) => void; lang: "ru" | "en"; className?: string;
}) {
  const c = auctionCopy[lang], [text, setText] = useState<string | null>(null);
  const invalid = text !== null && parseQuantity(text) === null;
  return <div className={clsx(styles.qty, className)} role="group" aria-labelledby={`${id}-label`}>
    <span id={`${id}-label`} className={styles.fieldLabel}>{c.buyQuantity}</span>
    <div className={styles.qtyRow}>
      {COMPARE_QUANTITY_PRESETS.map(preset => <button key={preset} type="button" className={styles.qtyPreset} aria-pressed={!invalid && value === preset}
        onClick={() => { setText(null); onChange(preset); }}>{preset.toLocaleString(lang)}</button>)}
      <input id={id} className={styles.qtyInput} type="number" inputMode="numeric" min={1} max={1000000} step={1} aria-labelledby={`${id}-label`}
        aria-invalid={invalid} aria-describedby={invalid ? `${id}-error` : undefined}
        value={text ?? String(value)}
        onChange={event => { const raw = event.target.value, quantity = parseQuantity(raw); setText(raw); if (quantity !== null) onChange(quantity); }}
        onKeyDown={event => { if (event.key === "Escape") setText(null); }}
        onBlur={() => { if (!invalid) setText(null); }} />
    </div>
    {invalid ? <p className={styles.warning} id={`${id}-error`} role="status">{c.invalidQuantity} {value.toLocaleString(lang)}.</p> : null}
  </div>;
}
