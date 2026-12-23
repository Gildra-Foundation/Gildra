"use client";

import { useEffect, useState, type ReactNode } from "react";
import clsx from "clsx";
import { countdownParts, secondsLeft } from "./countdown";
import styles from "./AtlasCountdown.module.css";

/** Time left to a reset or a start: the two largest parts, down to seconds in the last hour. */
export function AtlasCountdown({ to, done, locale = "en", className }: {
  /** The moment: a date, its ISO text or milliseconds. */
  to: Date | string | number;
  /** Stands here once the moment has come; nothing unless given. */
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
      const seconds = secondsLeft(end, Date.now());
      setLeft(seconds);
      if (seconds) timer = window.setTimeout(tick, seconds > 3600 ? 15_000 : 1000 - (Date.now() % 1000));
    };
    tick();
    const wake = () => { if (!document.hidden) { window.clearTimeout(timer); tick(); } };
    document.addEventListener("visibilitychange", wake);
    return () => { window.clearTimeout(timer); document.removeEventListener("visibilitychange", wake); };
  }, [end]);
  if (left === 0) return <>{done}</>;
  return (
    <time className={clsx(styles.countdown, className)} dateTime={new Date(end).toISOString()} role="timer" suppressHydrationWarning>
      {countdownParts(left, locale).map(({ value, unit }) => <span key={unit}><b>{value}</b> {unit}</span>)}
    </time>
  );
}
