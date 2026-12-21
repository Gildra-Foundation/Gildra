"use client";
import { useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { copyText } from "@gildra/atlas-ui/clipboard";
import styles from "./professions.module.css";

/** A small inline button that copies a game command (a waypoint, a macro). `children` is what the player reads on it. */
export function CopyCommand({ text, copy, copied, failed, children }: { text: string; copy: string; copied: string; failed: string; children: ReactNode }) {
  const [state, setState] = useState<"idle" | "done" | "error">("idle");
  const run = async () => {
    try { await copyText(text); setState("done"); } catch { setState("error"); }
    window.setTimeout(() => setState("idle"), 1800);
  };
  return <button type="button" className={styles.copyButton} data-state={state} onClick={run} title={text.length <= 80 ? text : undefined}>
    <span className={styles.visuallyHidden}>{copy}: </span>{children}
    {state === "done" ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
    <span className={state === "error" ? styles.copyError : styles.visuallyHidden} role="status">{state === "done" ? copied : state === "error" ? failed : ""}</span>
  </button>;
}
