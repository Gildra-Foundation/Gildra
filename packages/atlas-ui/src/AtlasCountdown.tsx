"use client";

import { useEffect, useState, type ReactNode } from "react";
import clsx from "clsx";
import styles from "./AtlasCountdown.module.css";

const units = { en: ["d", "h", "min", "s"], ru: ["д", "ч", "мин", "с"] };
const steps = [86_400, 3600, 60, 1];

/** Time left to a moment: the two largest parts, down to seconds in the last hour. `done` replaces it afterwards. */
export function AtlasCountdown({ to, done, locale = "en", className }: {
  /** The moment. */
  to: Date | string | number;
  /** Stands here once the moment has come. */
  done?: ReactNode;
  locale?: "en" | "ru";
  className?: string;
}) {
  const end = new Date(to).getTime();
  // The server does not know the reader's clock: the numbers come with the first tick in the browser.
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds) timer = window.setTimeout(tick, seconds > 3600 ? 15_000 : 1000 - (Date.now() % 1000));
    };
    tick();
    const wake = () => { if (!document.hidden) { window.clearTimeout(timer); tick(); } };
    document.addEventListener("visibilitychange", wake);
    return () => { window.clearTimeout(timer); document.removeEventListener("visibilitychange", wake); };
  }, [end]);
  if (left === 0) return <>{done}</>;
  const parts = steps.map((size, index) => Math.floor((left ?? 0) % (steps[index - 1] ?? Infinity) / size));
  const first = left === null ? 1 : Math.min(2, Math.max(0, parts.findIndex(Boolean)));
  return (
    <time className={clsx(styles.countdown, className)} dateTime={new Date(end).toISOString()} role="timer" suppressHydrationWarning>
      {[first, first + 1].map((index) => <span key={index}><b>{left === null ? "–" : index > first ? String(parts[index]).padStart(2, "0") : parts[index]}</b> {units[locale][index]}</span>)}
    </time>
  );
}
