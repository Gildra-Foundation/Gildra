"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import clsx from "clsx";
import { copyText } from "./clipboard";
import { AtlasHidden } from "./AtlasHidden";
import styles from "./AtlasCopyField.module.css";

const words = { en: { copy: "Copy", done: "Copied", failed: "Select the text and copy it" }, ru: { copy: "Скопировать", done: "Скопировано", failed: "Выделите текст и скопируйте" } };

/** A line or a block to take away with one press: a talent string, a macro, code. */
export function AtlasCopyField({ value, label, lines, children, locale = "en", className }: {
  /** The text that is copied. */
  value: string;
  label: string;
  /** Keeps the line breaks: a macro, code. Without it the text stays one scrolling line. */
  lines?: boolean;
  /** The same text drawn another way: coloured code. */
  children?: ReactNode;
  locale?: "en" | "ru";
  className?: string;
}) {
  const text = words[locale];
  const [state, setState] = useState<"copy" | "done" | "failed">("copy");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  async function copy() {
    window.clearTimeout(timer.current);
    try { await copyText(value); setState("done"); } catch { setState("failed"); }
    timer.current = window.setTimeout(() => setState("copy"), 2400);
  }
  return (
    <div className={clsx(styles.field, className)} data-lines={lines || undefined}>
      <pre tabIndex={0} aria-label={label}><code>{children ?? value}</code></pre>
      <button type="button" onClick={copy} aria-label={`${text.copy}: ${label}`} title={text[state]} data-state={state}>{state === "done" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}</button>
      <AtlasHidden role="status">{state === "copy" ? "" : text[state]}</AtlasHidden>
    </div>
  );
}
